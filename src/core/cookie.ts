/**
 * Cookie configuration helpers
 */

import type { CookieOptions } from './types';

/**
 * Get secure cookie defaults for production
 */
export function getSecureCookieDefaults(isProduction: boolean = true): Partial<CookieOptions> {
  return {
    httpOnly: true,
    secure: isProduction,
    sameSite: 'lax',
    path: '/',
  };
}

/**
 * Generate Set-Cookie header value
 */
export function serializeCookie(name: string, value: string, options: CookieOptions): string {
  const parts: string[] = [`${name}=${encodeURIComponent(value)}`];

  if (options.domain) {
    parts.push(`Domain=${options.domain}`);
  }

  if (options.path) {
    parts.push(`Path=${options.path}`);
  }

  if (options.maxAge !== undefined) {
    parts.push(`Max-Age=${options.maxAge}`);
  }

  if (options.httpOnly) {
    parts.push('HttpOnly');
  }

  if (options.secure) {
    parts.push('Secure');
  }

  if (options.sameSite) {
    const sameSite = options.sameSite.charAt(0).toUpperCase() + options.sameSite.slice(1);
    parts.push(`SameSite=${sameSite}`);
  }

  return parts.join('; ');
}

/**
 * Parse Cookie header value
 */
export function parseCookie(cookieHeader: string): Record<string, string> {
  const cookies: Record<string, string> = {};

  if (!cookieHeader) return cookies;

  const pairs = cookieHeader.split(';');

  for (const pair of pairs) {
    const [name, ...rest] = pair.split('=');
    if (name && rest.length > 0) {
      const trimmedName = name.trim();
      const value = rest.join('=').trim();
      cookies[trimmedName] = decodeURIComponent(value);
    }
  }

  return cookies;
}

/**
 * Create a cookie deletion header
 */
export function deleteCookie(name: string, options: Partial<CookieOptions> = {}): string {
  return serializeCookie(name, '', {
    ...options,
    name,
    maxAge: 0,
  });
}
