/**
 * Core type definitions for Tungsten authentication primitives
 */

/**
 * Key provider abstraction for multi-tenant JWT signing/verification
 */
export interface KeyProvider {
  /**
   * Get signing key for JWT creation
   * @param kid - Optional key ID for rotation
   */
  getSigningKey(kid?: string): Promise<SigningKey>;

  /**
   * Get verification key for JWT validation
   * @param kid - Key ID from JWT header
   */
  getVerificationKey(kid: string): Promise<VerificationKey>;
}

/**
 * Signing key for JWT creation
 */
export interface SigningKey {
  kid: string;
  algorithm: 'HS256' | 'RS256';
  key: string | Uint8Array;
}

/**
 * Verification key for JWT validation
 */
export interface VerificationKey {
  algorithm: 'HS256' | 'RS256';
  key: string | Uint8Array;
}

/**
 * JWT payload structure
 */
export interface JWTPayload {
  sub: string;
  iat?: number;
  exp?: number;
  iss?: string;
  aud?: string | string[];
  jti?: string;
  [key: string]: unknown;
}

/**
 * Options for signing access tokens
 */
export interface SignAccessTokenOptions {
  expiresIn: string | number;
  issuer?: string;
  audience?: string | string[];
  keyProvider: KeyProvider;
  kid?: string;
}

/**
 * Options for verifying access tokens
 */
export interface VerifyAccessTokenOptions {
  keyProvider: KeyProvider;
  issuer?: string;
  audience?: string | string[];
  clockTolerance?: number;
}

/**
 * Options for refresh token rotation
 */
export interface RotateRefreshTokenOptions {
  keyProvider: KeyProvider;
  onTokenReused?: (jti: string) => Promise<void>;
}

/**
 * Result of refresh token rotation
 */
export interface RefreshTokenRotationResult {
  accessToken: string;
  refreshToken: string;
  payload: JWTPayload;
}

/**
 * Options for API key generation
 */
export interface GenerateApiKeyOptions {
  prefix?: string;
  length?: number;
}

/**
 * Security event hook for monitoring
 */
export interface SecurityEventHook {
  onTokenReused?(jti: string, metadata: Record<string, unknown>): Promise<void>;
  onTokenExpired?(jti: string, metadata: Record<string, unknown>): Promise<void>;
  onInvalidSignature?(metadata: Record<string, unknown>): Promise<void>;
  onPasswordHashingFailure?(error: Error): Promise<void>;
}

/**
 * Instrumentation adapter for metrics
 */
export interface InstrumentationAdapter {
  recordTokenGeneration(duration: number, metadata: Record<string, unknown>): void;
  recordTokenVerification(duration: number, success: boolean, metadata: Record<string, unknown>): void;
  recordPasswordHashing(duration: number, metadata: Record<string, unknown>): void;
  recordPasswordVerification(duration: number, success: boolean): void;
}

/**
 * Cookie configuration options
 */
export interface CookieOptions {
  name: string;
  domain?: string;
  path?: string;
  secure?: boolean;
  httpOnly?: boolean;
  sameSite?: 'strict' | 'lax' | 'none';
  maxAge?: number;
}

/**
 * TOTP configuration options
 */
export interface TOTPOptions {
  period?: number;
  digits?: number;
  algorithm?: 'SHA1' | 'SHA256' | 'SHA512';
  window?: number;
}

/**
 * TOTP verification result
 */
export interface TOTPVerificationResult {
  valid: boolean;
  delta?: number;
}
