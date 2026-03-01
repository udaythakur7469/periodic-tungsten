/**
 * Opaque token generation for session identifiers
 */

import { sha256 } from '@noble/hashes/sha256';

const TOKEN_LENGTH = 32;

/**
 * Generate a cryptographically secure opaque token
 * @returns Base64url encoded token
 */
export function generateOpaqueToken(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(TOKEN_LENGTH));
  return Buffer.from(bytes).toString('base64url');
}

/**
 * Hash an opaque token for storage
 * @param token - Plain opaque token
 * @returns Hashed token (hex encoded)
 */
export function hashOpaqueToken(token: string): string {
  if (!token || token.length === 0) {
    throw new Error('Token cannot be empty');
  }

  const hash = sha256(new TextEncoder().encode(token));
  return Buffer.from(hash).toString('hex');
}
