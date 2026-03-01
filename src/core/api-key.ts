/**
 * API key generation and verification utilities
 */

import { sha256 } from '@noble/hashes/sha256';
import { timingSafeCompare } from './jwt';
import type { GenerateApiKeyOptions } from './types';

const DEFAULT_KEY_LENGTH = 32;
const ENCODING = 'base64url';

/**
 * Generate a cryptographically secure API key
 * @param options - Generation options
 * @returns API key with optional prefix
 */
export function generateApiKey(options: GenerateApiKeyOptions = {}): string {
  const { prefix = '', length = DEFAULT_KEY_LENGTH } = options;

  if (length < 16) {
    throw new Error('API key length must be at least 16 bytes');
  }

  const bytes = crypto.getRandomValues(new Uint8Array(length));
  const key = Buffer.from(bytes).toString(ENCODING);

  return prefix ? `${prefix}${key}` : key;
}

/**
 * Hash an API key for storage
 * @param apiKey - Plain API key
 * @returns Hashed key (hex encoded)
 */
export function hashApiKey(apiKey: string): string {
  if (!apiKey || apiKey.length === 0) {
    throw new Error('API key cannot be empty');
  }

  const hash = sha256(new TextEncoder().encode(apiKey));
  return Buffer.from(hash).toString('hex');
}

/**
 * Verify an API key against a stored hash
 * @param apiKey - Plain API key
 * @param hash - Stored hash
 * @returns True if key matches hash
 */
export function verifyApiKey(apiKey: string, hash: string): boolean {
  if (!apiKey || !hash) {
    return false;
  }

  try {
    const computedHash = hashApiKey(apiKey);
    return timingSafeCompare(computedHash, hash);
  } catch {
    return false;
  }
}

/**
 * Extract prefix from an API key
 * @param apiKey - API key with potential prefix
 * @returns Prefix or empty string
 */
export function extractPrefix(apiKey: string): string {
  const match = apiKey.match(/^([a-z_]+)_/i);
  return match ? match[0] : '';
}
