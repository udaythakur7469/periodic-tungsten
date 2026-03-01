/**
 * @periodic/tungsten
 * Production-grade authentication primitives
 */

// Core types
export type {
  KeyProvider,
  SigningKey,
  VerificationKey,
  JWTPayload,
  SignAccessTokenOptions,
  VerifyAccessTokenOptions,
  RotateRefreshTokenOptions,
  RefreshTokenRotationResult,
  GenerateApiKeyOptions,
  SecurityEventHook,
  InstrumentationAdapter,
  CookieOptions,
  TOTPOptions,
  TOTPVerificationResult,
} from './core/types';

// JWT utilities
export {
  signAccessToken,
  verifyAccessToken,
  rotateRefreshToken,
  timingSafeCompare,
} from './core/jwt';

// Password hashing
export { hashPassword, verifyPassword, needsRehash } from './core/password';

// API keys
export {
  generateApiKey,
  hashApiKey,
  verifyApiKey,
  extractPrefix,
} from './core/api-key';

// Opaque tokens
export { generateOpaqueToken, hashOpaqueToken } from './core/opaque-token';

// TOTP
export {
  generateTOTPSecret,
  generateTOTP,
  verifyTOTP,
} from './core/totp';

// HMAC signing
export {
  signPayload,
  verifySignature,
  signRequest,
  verifyRequest,
} from './core/hmac';

// Cookie utilities
export {
  getSecureCookieDefaults,
  serializeCookie,
  parseCookie,
  deleteCookie,
} from './core/cookie';

// Key providers
export {
  SimpleKeyProvider,
  RotatingKeyProvider,
  MultiTenantKeyProvider,
} from './core/key-provider';
