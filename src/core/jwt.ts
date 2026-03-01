/**
 * JWT access and refresh token utilities with HS256/RS256 support
 */

import { SignJWT, jwtVerify, JWTPayload as JoseJWTPayload } from 'jose';
import { timingSafeEqual } from 'crypto';
import type {
  JWTPayload,
  SignAccessTokenOptions,
  VerifyAccessTokenOptions,
  RotateRefreshTokenOptions,
  RefreshTokenRotationResult,
} from './types';

/**
 * Parse duration string to seconds
 * @example "15m" -> 900, "7d" -> 604800
 */
function parseDuration(duration: string | number): number {
  if (typeof duration === 'number') return duration;

  const match = duration.match(/^(\d+)([smhd])$/);
  if (!match) throw new Error(`Invalid duration format: ${duration}`);

  const value = parseInt(match[1], 10);
  const unit = match[2];

  const multipliers: Record<string, number> = {
    s: 1,
    m: 60,
    h: 3600,
    d: 86400,
  };

  return value * multipliers[unit];
}

/**
 * Sign an access token with JWT
 */
export async function signAccessToken(
  payload: JWTPayload,
  options: SignAccessTokenOptions
): Promise<string> {
  const { expiresIn, issuer, audience, keyProvider, kid } = options;

  const signingKey = await keyProvider.getSigningKey(kid);
  const expiresInSeconds = parseDuration(expiresIn);

  let key: Uint8Array | CryptoKey;

  if (signingKey.algorithm === 'HS256') {
    key = typeof signingKey.key === 'string'
      ? new TextEncoder().encode(signingKey.key)
      : signingKey.key;
  } else {
    const privateKey = typeof signingKey.key === 'string'
      ? signingKey.key
      : new TextDecoder().decode(signingKey.key);
    
    key = await crypto.subtle.importKey(
      'pkcs8',
      new TextEncoder().encode(privateKey),
      { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
      false,
      ['sign']
    );
  }

  const jwt = new SignJWT(payload as unknown as JoseJWTPayload)
    .setProtectedHeader({ alg: signingKey.algorithm, kid: signingKey.kid })
    .setIssuedAt()
    .setExpirationTime(Math.floor(Date.now() / 1000) + expiresInSeconds);

  if (issuer) jwt.setIssuer(issuer);
  if (audience) jwt.setAudience(audience);
  if (payload.sub) jwt.setSubject(payload.sub);

  return jwt.sign(key);
}

/**
 * Verify an access token
 */
export async function verifyAccessToken(
  token: string,
  options: VerifyAccessTokenOptions
): Promise<JWTPayload> {
  const { keyProvider, issuer, audience, clockTolerance = 60 } = options;

  let header;
  try {
    const parts = token.split('.');
    if (parts.length !== 3) throw new Error('Invalid JWT format');
    header = JSON.parse(Buffer.from(parts[0], 'base64url').toString());
  } catch {
    throw new Error('Invalid JWT header');
  }

  const kid = header.kid as string;
  if (!kid) throw new Error('Missing kid in JWT header');

  const verificationKey = await keyProvider.getVerificationKey(kid);

  let key: Uint8Array | CryptoKey;

  if (verificationKey.algorithm === 'HS256') {
    key = typeof verificationKey.key === 'string'
      ? new TextEncoder().encode(verificationKey.key)
      : verificationKey.key;
  } else {
    const publicKey = typeof verificationKey.key === 'string'
      ? verificationKey.key
      : new TextDecoder().decode(verificationKey.key);
    
    key = await crypto.subtle.importKey(
      'spki',
      new TextEncoder().encode(publicKey),
      { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
      false,
      ['verify']
    );
  }

  const verified = await jwtVerify(token, key, {
    issuer,
    audience,
    clockTolerance,
  });

  return verified.payload as JWTPayload;
}

/**
 * Rotate refresh token with replay protection
 */
export async function rotateRefreshToken(
  oldRefreshToken: string,
  options: RotateRefreshTokenOptions
): Promise<RefreshTokenRotationResult> {
  const { keyProvider, onTokenReused } = options;

  let payload: JWTPayload;
  try {
    payload = await verifyAccessToken(oldRefreshToken, { keyProvider });
  } catch {
    throw new Error('Invalid refresh token');
  }

  if (payload.reused) {
    if (onTokenReused) {
      await onTokenReused(payload.jti || 'unknown');
    }
    throw new Error('Refresh token reuse detected');
  }

  const jti = generateJTI();
  const newPayload: JWTPayload = {
    sub: payload.sub,
    jti,
  };

  const accessToken = await signAccessToken(newPayload, {
    expiresIn: '15m',
    keyProvider,
  });

  const refreshToken = await signAccessToken(
    { ...newPayload, type: 'refresh' },
    {
      expiresIn: '7d',
      keyProvider,
    }
  );

  return {
    accessToken,
    refreshToken,
    payload: newPayload,
  };
}

/**
 * Generate unique JWT ID
 */
function generateJTI(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return Buffer.from(bytes).toString('base64url');
}

/**
 * Timing-safe string comparison
 */
export function timingSafeCompare(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  return timingSafeEqual(bufA, bufB);
}
