/**
 * Usage examples for @periodic/tungsten
 */

import {
  signAccessToken,
  verifyAccessToken,
  rotateRefreshToken,
  hashPassword,
  verifyPassword,
  generateApiKey,
  hashApiKey,
  verifyApiKey,
  generateOpaqueToken,
  hashOpaqueToken,
  generateTOTPSecret,
  generateTOTP,
  verifyTOTP,
  signPayload,
  verifySignature,
  SimpleKeyProvider,
  RotatingKeyProvider,
} from '@periodic/tungsten';

async function main() {
  console.log('=== @periodic/tungsten Examples ===\n');

  // 1. JWT Access Tokens
  console.log('1. JWT Access Tokens');
  const keyProvider = new SimpleKeyProvider('your-secret-key-minimum-32-characters', 'HS256');

  const accessToken = await signAccessToken(
    { sub: 'user_123', role: 'admin' },
    {
      expiresIn: '15m',
      issuer: 'api.example.com',
      audience: 'dashboard',
      keyProvider,
    }
  );
  console.log('Access Token:', accessToken.substring(0, 50) + '...');

  const payload = await verifyAccessToken(accessToken, {
    keyProvider,
    issuer: 'api.example.com',
    audience: 'dashboard',
  });
  console.log('Verified Payload:', payload);

  // 2. Refresh Token Rotation
  console.log('\n2. Refresh Token Rotation');
  const refreshToken = await signAccessToken(
    { sub: 'user_123', type: 'refresh' },
    {
      expiresIn: '7d',
      keyProvider,
    }
  );

  const rotated = await rotateRefreshToken(refreshToken, {
    keyProvider,
    onTokenReused: async (jti) => {
      console.log('⚠️ Token reuse detected:', jti);
    },
  });
  console.log('New Access Token:', rotated.accessToken.substring(0, 50) + '...');

  // 3. Password Hashing
  console.log('\n3. Password Hashing (Argon2id)');
  const password = 'MySecurePassword123!';
  const hash = await hashPassword(password);
  console.log('Password Hash:', hash.substring(0, 50) + '...');

  const isValid = await verifyPassword(password, hash);
  console.log('Password Valid:', isValid);

  // 4. API Keys
  console.log('\n4. API Key Generation');
  const apiKey = generateApiKey({ prefix: 'sk_live_' });
  console.log('API Key:', apiKey);

  const apiKeyHash = hashApiKey(apiKey);
  console.log('API Key Hash:', apiKeyHash.substring(0, 50) + '...');

  const apiKeyValid = verifyApiKey(apiKey, apiKeyHash);
  console.log('API Key Valid:', apiKeyValid);

  // 5. Opaque Tokens
  console.log('\n5. Opaque Session Tokens');
  const sessionId = generateOpaqueToken();
  console.log('Session ID:', sessionId);

  const sessionHash = hashOpaqueToken(sessionId);
  console.log('Session Hash:', sessionHash.substring(0, 50) + '...');

  // 6. TOTP
  console.log('\n6. TOTP (Two-Factor Authentication)');
  const totpSecret = generateTOTPSecret();
  console.log('TOTP Secret:', totpSecret);

  const totpCode = generateTOTP(totpSecret);
  console.log('TOTP Code:', totpCode);

  const totpResult = verifyTOTP(totpCode, totpSecret);
  console.log('TOTP Valid:', totpResult.valid);

  // 7. HMAC Signing
  console.log('\n7. HMAC Request Signing');
  const requestBody = { userId: '123', action: 'transfer', amount: 100 };
  const hmacSecret = 'webhook-secret';
  const signature = signPayload(requestBody, hmacSecret);
  console.log('HMAC Signature:', signature);

  const signatureValid = verifySignature(requestBody, signature, hmacSecret);
  console.log('Signature Valid:', signatureValid);

  // 8. Key Rotation
  console.log('\n8. Key Rotation');
  const rotatingProvider = new RotatingKeyProvider({
    kid: 'key-2024-01',
    secret: 'secret-key-2024-01-minimum-32-chars',
    algorithm: 'HS256',
  });

  rotatingProvider.addKey('key-2024-02', 'secret-key-2024-02-minimum-32-chars', 'HS256');
  rotatingProvider.setCurrentKey('key-2024-02');

  console.log('Available Keys:', rotatingProvider.getKeyIds());

  const rotatedToken = await signAccessToken(
    { sub: 'user_456' },
    { expiresIn: '1h', keyProvider: rotatingProvider }
  );
  console.log('Token with Rotated Key:', rotatedToken.substring(0, 50) + '...');

  console.log('\n=== Examples Complete ===');
}

main().catch(console.error);
