/**
 * Comprehensive tests for @periodic/tungsten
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
  signRequest,
  verifyRequest,
  SimpleKeyProvider,
  RotatingKeyProvider,
  timingSafeCompare,
} from '../src';

describe('@periodic/tungsten', () => {
  describe('JWT Operations', () => {
    const keyProvider = new SimpleKeyProvider('test-secret-key-minimum-32-chars', 'HS256');

    test('should sign and verify access token', async () => {
      const payload = { sub: 'user_123', role: 'admin' };

      const token = await signAccessToken(payload, {
        expiresIn: '15m',
        issuer: 'test-issuer',
        audience: 'test-audience',
        keyProvider,
      });

      expect(token).toBeTruthy();
      expect(typeof token).toBe('string');

      const verified = await verifyAccessToken(token, {
        keyProvider,
        issuer: 'test-issuer',
        audience: 'test-audience',
      });

      expect(verified.sub).toBe('user_123');
      expect(verified.role).toBe('admin');
    });

    test('should reject token with wrong issuer', async () => {
      const payload = { sub: 'user_123' };

      const token = await signAccessToken(payload, {
        expiresIn: '15m',
        issuer: 'issuer-a',
        keyProvider,
      });

      await expect(
        verifyAccessToken(token, {
          keyProvider,
          issuer: 'issuer-b',
        })
      ).rejects.toThrow();
    });

    test('should reject token with wrong audience', async () => {
      const payload = { sub: 'user_123' };

      const token = await signAccessToken(payload, {
        expiresIn: '15m',
        audience: 'audience-a',
        keyProvider,
      });

      await expect(
        verifyAccessToken(token, {
          keyProvider,
          audience: 'audience-b',
        })
      ).rejects.toThrow();
    });

    test('should handle token expiration', async () => {
      const payload = { sub: 'user_123' };

      const token = await signAccessToken(payload, {
        expiresIn: 1,
        keyProvider,
      });

      await new Promise((resolve) => setTimeout(resolve, 1500));

      await expect(verifyAccessToken(token, { keyProvider, clockTolerance: 0 })).rejects.toThrow();
    });
  });

  describe('Refresh Token Rotation', () => {
    const keyProvider = new SimpleKeyProvider('test-secret-key-minimum-32-chars', 'HS256');

    test('should rotate refresh token', async () => {
      const initialPayload = { sub: 'user_123' };

      const initialToken = await signAccessToken(
        { ...initialPayload, type: 'refresh' },
        {
          expiresIn: '7d',
          keyProvider,
        }
      );

      const result = await rotateRefreshToken(initialToken, { keyProvider });

      expect(result.accessToken).toBeTruthy();
      expect(result.refreshToken).toBeTruthy();
      expect(result.payload.sub).toBe('user_123');
      expect(result.payload.jti).toBeTruthy();
    });

    test('should reject invalid refresh token', async () => {
      await expect(rotateRefreshToken('invalid.token.here', { keyProvider })).rejects.toThrow(
        'Invalid refresh token'
      );
    });
  });

  describe('Password Hashing', () => {
    test('should hash and verify password', async () => {
      const password = 'StrongPassword123!';
      const hash = await hashPassword(password);

      expect(hash).toBeTruthy();
      expect(hash).not.toBe(password);

      const valid = await verifyPassword(password, hash);
      expect(valid).toBe(true);

      const invalid = await verifyPassword('WrongPassword', hash);
      expect(invalid).toBe(false);
    });

    test('should reject empty password', async () => {
      await expect(hashPassword('')).rejects.toThrow('Password cannot be empty');
    });

    test('should reject too long password', async () => {
      const longPassword = 'a'.repeat(129);
      await expect(hashPassword(longPassword)).rejects.toThrow('Password exceeds maximum length');
    });

    test('should handle invalid hash gracefully', async () => {
      const valid = await verifyPassword('password', 'invalid-hash');
      expect(valid).toBe(false);
    });
  });

  describe('API Keys', () => {
    test('should generate API key with prefix', () => {
      const key = generateApiKey({ prefix: 'sk_test_' });
      expect(key).toMatch(/^sk_test_/);
    });

    test('should generate API key without prefix', () => {
      const key = generateApiKey();
      expect(key).toBeTruthy();
      expect(key.length).toBeGreaterThan(20);
    });

    test('should hash and verify API key', () => {
      const key = generateApiKey({ prefix: 'sk_live_' });
      const hash = hashApiKey(key);

      expect(hash).toBeTruthy();
      expect(hash).not.toBe(key);

      const valid = verifyApiKey(key, hash);
      expect(valid).toBe(true);

      const invalid = verifyApiKey('wrong-key', hash);
      expect(invalid).toBe(false);
    });

    test('should reject short key length', () => {
      expect(() => generateApiKey({ length: 8 })).toThrow(
        'API key length must be at least 16 bytes'
      );
    });

    test('should reject empty API key for hashing', () => {
      expect(() => hashApiKey('')).toThrow('API key cannot be empty');
    });
  });

  describe('Opaque Tokens', () => {
    test('should generate opaque token', () => {
      const token = generateOpaqueToken();
      expect(token).toBeTruthy();
      expect(token.length).toBeGreaterThan(20);
    });

    test('should hash opaque token', () => {
      const token = generateOpaqueToken();
      const hash = hashOpaqueToken(token);

      expect(hash).toBeTruthy();
      expect(hash).not.toBe(token);
    });

    test('should reject empty token', () => {
      expect(() => hashOpaqueToken('')).toThrow('Token cannot be empty');
    });
  });

  describe('TOTP', () => {
    test('should generate and verify TOTP', () => {
      const secret = generateTOTPSecret();
      expect(secret).toBeTruthy();

      const code = generateTOTP(secret);
      expect(code).toMatch(/^\d{6}$/);

      const result = verifyTOTP(code, secret);
      expect(result.valid).toBe(true);
      expect(result.delta).toBe(0);
    });

    test('should reject invalid TOTP code', () => {
      const secret = generateTOTPSecret();
      const result = verifyTOTP('000000', secret);
      expect(result.valid).toBe(false);
    });

    test('should support window tolerance', () => {
      const secret = generateTOTPSecret();
      const code = generateTOTP(secret);

      const result = verifyTOTP(code, secret, { window: 2 });
      expect(result.valid).toBe(true);
    });
  });

  describe('HMAC Signing', () => {
    const secret = 'my-signing-secret';

    test('should sign and verify payload', () => {
      const payload = { userId: '123', action: 'login' };
      const signature = signPayload(payload, secret);

      expect(signature).toBeTruthy();

      const valid = verifySignature(payload, signature, secret);
      expect(valid).toBe(true);

      const invalid = verifySignature({ userId: '456' }, signature, secret);
      expect(invalid).toBe(false);
    });

    test('should sign and verify string payload', () => {
      const payload = 'test-data';
      const signature = signPayload(payload, secret);

      const valid = verifySignature(payload, signature, secret);
      expect(valid).toBe(true);
    });

    test('should sign and verify request with timestamp', () => {
      const payload = { data: 'test' };
      const { signature, timestamp } = signRequest(payload, secret);

      const valid = verifyRequest(payload, signature, timestamp, secret);
      expect(valid).toBe(true);
    });

    test('should reject expired request', () => {
      const payload = { data: 'test' };
      const oldTimestamp = Math.floor(Date.now() / 1000) - 400;
      const { signature } = signRequest(payload, secret, oldTimestamp);

      const valid = verifyRequest(payload, signature, oldTimestamp, secret, 300);
      expect(valid).toBe(false);
    });
  });

  describe('Key Providers', () => {
    test('should work with SimpleKeyProvider', async () => {
      const provider = new SimpleKeyProvider('test-secret', 'HS256', 'key1');

      const signingKey = await provider.getSigningKey();
      expect(signingKey.kid).toBe('key1');
      expect(signingKey.algorithm).toBe('HS256');

      const verificationKey = await provider.getVerificationKey('key1');
      expect(verificationKey.algorithm).toBe('HS256');
    });

    test('should support key rotation', async () => {
      const provider = new RotatingKeyProvider({
        kid: 'key1',
        secret: 'secret1',
        algorithm: 'HS256',
      });

      provider.addKey('key2', 'secret2', 'HS256');
      provider.setCurrentKey('key2');

      const signingKey = await provider.getSigningKey();
      expect(signingKey.kid).toBe('key2');

      const verificationKey = await provider.getVerificationKey('key1');
      expect(verificationKey).toBeTruthy();

      provider.removeKey('key1');
      expect(provider.getKeyIds()).toEqual(['key2']);
    });

    test('should prevent removing current signing key', async () => {
      const provider = new RotatingKeyProvider({
        kid: 'key1',
        secret: 'secret1',
        algorithm: 'HS256',
      });

      expect(() => provider.removeKey('key1')).toThrow('Cannot remove the current signing key');
    });
  });

  describe('Timing Safety', () => {
    test('timingSafeCompare should be timing-safe', () => {
      const a = 'secret-value-12345';
      const b = 'secret-value-12345';
      const c = 'different-value-12';

      expect(timingSafeCompare(a, b)).toBe(true);
      expect(timingSafeCompare(a, c)).toBe(false);
      expect(timingSafeCompare(a, '')).toBe(false);
    });
  });
});
