/**
 * Argon2id password hashing with secure defaults
 */

const ARGON2_OPTIONS = {
  // argon2id = 2, hardcoded to avoid ESM named export resolution issues
  // with native Node addons. argon2.argon2id is undefined when imported
  // via dynamic ESM import due to CJS/ESM interop limitations.
  type: 2 as 0 | 1 | 2,
  memoryCost: 65536, // 64 MB - OWASP recommended minimum
  timeCost: 3, // 3 iterations
  parallelism: 4, // 4 threads
  hashLength: 32, // 256-bit output
};

async function getArgon2() {
  const mod = await import('argon2');
  const argon2 = mod.default ?? mod;
  if (typeof argon2.hash !== 'function' || typeof argon2.verify !== 'function') {
    throw new Error('[tungsten] argon2 module loaded incorrectly - hash/verify not available');
  }
  return argon2 as typeof mod;
}

export async function hashPassword(password: string): Promise<string> {
  if (!password || password.length === 0) {
    throw new Error('Password cannot be empty');
  }
  if (password.length > 128) {
    throw new Error('Password exceeds maximum length of 128 characters');
  }
  try {
    const argon2 = await getArgon2();
    return await argon2.hash(password, ARGON2_OPTIONS);
  } catch (err) {
    // Re-throw validation errors as-is
    if (
      err instanceof Error &&
      (err.message === 'Password cannot be empty' ||
        err.message === 'Password exceeds maximum length of 128 characters')
    ) {
      throw err;
    }
    // Wrap internal argon2 errors to avoid leaking implementation details
    throw new Error('Password hashing failed');
  }
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  if (!password || !hash) return false;
  try {
    const argon2 = await getArgon2();
    return await argon2.verify(hash, password);
  } catch {
    return false;
  }
}

export async function needsRehash(hash: string): Promise<boolean> {
  try {
    const argon2 = await getArgon2();
    return argon2.needsRehash(hash, ARGON2_OPTIONS);
  } catch {
    return true;
  }
}
