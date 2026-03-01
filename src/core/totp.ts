/**
 * TOTP (Time-based One-Time Password) implementation (RFC 6238)
 */

import { createHmac } from 'crypto';
import type { TOTPOptions, TOTPVerificationResult } from './types';

const DEFAULT_PERIOD = 30;
const DEFAULT_DIGITS = 6;
const DEFAULT_ALGORITHM = 'SHA1';
const DEFAULT_WINDOW = 1;

/**
 * Generate a TOTP secret
 * @returns Base32 encoded secret
 */
export function generateTOTPSecret(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(20));
  return base32Encode(bytes);
}

/**
 * Generate a TOTP code
 * @param secret - Base32 encoded secret
 * @param options - TOTP options
 * @returns 6-digit TOTP code
 */
export function generateTOTP(secret: string, options: TOTPOptions = {}): string {
  const {
    period = DEFAULT_PERIOD,
    digits = DEFAULT_DIGITS,
    algorithm = DEFAULT_ALGORITHM,
  } = options;

  const counter = Math.floor(Date.now() / 1000 / period);
  return generateHOTP(secret, counter, { digits, algorithm });
}

/**
 * Verify a TOTP code
 * @param code - User-provided code
 * @param secret - Base32 encoded secret
 * @param options - TOTP options
 * @returns Verification result with delta
 */
export function verifyTOTP(
  code: string,
  secret: string,
  options: TOTPOptions = {}
): TOTPVerificationResult {
  const {
    period = DEFAULT_PERIOD,
    digits = DEFAULT_DIGITS,
    algorithm = DEFAULT_ALGORITHM,
    window = DEFAULT_WINDOW,
  } = options;

  const currentCounter = Math.floor(Date.now() / 1000 / period);

  for (let i = -window; i <= window; i++) {
    const counter = currentCounter + i;
    const expectedCode = generateHOTP(secret, counter, { digits, algorithm });

    if (timingSafeEqual(code, expectedCode)) {
      return { valid: true, delta: i };
    }
  }

  return { valid: false };
}

/**
 * Generate HOTP (HMAC-based One-Time Password)
 */
function generateHOTP(
  secret: string,
  counter: number,
  options: { digits: number; algorithm: string }
): string {
  const { digits, algorithm } = options;

  const secretBytes = base32Decode(secret);
  const counterBuffer = Buffer.allocUnsafe(8);
  counterBuffer.writeBigUInt64BE(BigInt(counter));

  const hmac = createHmac(algorithm.toLowerCase(), secretBytes);
  hmac.update(counterBuffer);
  const hash = hmac.digest();

  const offset = hash[hash.length - 1] & 0x0f;
  const binary =
    ((hash[offset] & 0x7f) << 24) |
    ((hash[offset + 1] & 0xff) << 16) |
    ((hash[offset + 2] & 0xff) << 8) |
    (hash[offset + 3] & 0xff);

  const otp = binary % Math.pow(10, digits);
  return otp.toString().padStart(digits, '0');
}

/**
 * Base32 encode
 */
function base32Encode(data: Uint8Array): string {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  let bits = 0;
  let value = 0;
  let output = '';

  for (let i = 0; i < data.length; i++) {
    value = (value << 8) | data[i];
    bits += 8;

    while (bits >= 5) {
      output += alphabet[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }

  if (bits > 0) {
    output += alphabet[(value << (5 - bits)) & 31];
  }

  return output;
}

/**
 * Base32 decode
 */
function base32Decode(encoded: string): Buffer {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  const cleanInput = encoded.toUpperCase().replace(/[^A-Z2-7]/g, '');

  let bits = 0;
  let value = 0;
  const output: number[] = [];

  for (let i = 0; i < cleanInput.length; i++) {
    const idx = alphabet.indexOf(cleanInput[i]);
    if (idx === -1) continue;

    value = (value << 5) | idx;
    bits += 5;

    if (bits >= 8) {
      output.push((value >>> (bits - 8)) & 255);
      bits -= 8;
    }
  }

  return Buffer.from(output);
}

/**
 * Timing-safe string equality
 */
function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;

  let result = 0;
  for (let i = 0; i < a.length; i++) {
    result |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return result === 0;
}
