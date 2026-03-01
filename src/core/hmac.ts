/**
 * HMAC request signing and verification
 */

import { createHmac } from 'crypto';
import { timingSafeCompare } from './jwt';

const DEFAULT_ALGORITHM = 'sha256';

/**
 * Sign a payload with HMAC
 * @param payload - Data to sign (string or object)
 * @param secret - Signing secret
 * @param algorithm - HMAC algorithm (default: sha256)
 * @returns Hex-encoded signature
 */
export function signPayload(
  payload: string | Record<string, unknown>,
  secret: string,
  algorithm: string = DEFAULT_ALGORITHM
): string {
  if (!secret || secret.length === 0) {
    throw new Error('Secret cannot be empty');
  }

  const data = typeof payload === 'string' ? payload : JSON.stringify(payload);

  const hmac = createHmac(algorithm, secret);
  hmac.update(data);
  return hmac.digest('hex');
}

/**
 * Verify a payload signature
 * @param payload - Data to verify
 * @param signature - Expected signature
 * @param secret - Signing secret
 * @param algorithm - HMAC algorithm (default: sha256)
 * @returns True if signature is valid
 */
export function verifySignature(
  payload: string | Record<string, unknown>,
  signature: string,
  secret: string,
  algorithm: string = DEFAULT_ALGORITHM
): boolean {
  if (!signature || !secret) {
    return false;
  }

  try {
    const expectedSignature = signPayload(payload, secret, algorithm);
    return timingSafeCompare(signature, expectedSignature);
  } catch {
    return false;
  }
}

/**
 * Sign a request with timestamp to prevent replay attacks
 * @param payload - Request data
 * @param secret - Signing secret
 * @param timestamp - Unix timestamp (default: current time)
 * @returns Object with signature and timestamp
 */
export function signRequest(
  payload: string | Record<string, unknown>,
  secret: string,
  timestamp?: number
): { signature: string; timestamp: number } {
  const ts = timestamp ?? Math.floor(Date.now() / 1000);
  const data = typeof payload === 'string' ? payload : JSON.stringify(payload);
  const signedData = `${ts}.${data}`;

  return {
    signature: signPayload(signedData, secret),
    timestamp: ts,
  };
}

/**
 * Verify a signed request with timestamp validation
 * @param payload - Request data
 * @param signature - Request signature
 * @param timestamp - Request timestamp
 * @param secret - Signing secret
 * @param maxAge - Maximum age in seconds (default: 300)
 * @returns True if signature and timestamp are valid
 */
export function verifyRequest(
  payload: string | Record<string, unknown>,
  signature: string,
  timestamp: number,
  secret: string,
  maxAge: number = 300
): boolean {
  const now = Math.floor(Date.now() / 1000);
  const age = now - timestamp;

  if (age > maxAge || age < 0) {
    return false;
  }

  const data = typeof payload === 'string' ? payload : JSON.stringify(payload);
  const signedData = `${timestamp}.${data}`;

  return verifySignature(signedData, signature, secret);
}
