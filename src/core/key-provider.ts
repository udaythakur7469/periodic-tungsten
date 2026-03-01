/**
 * Key provider implementations for multi-tenant JWT signing
 */

import type { KeyProvider, SigningKey, VerificationKey } from './types';

/**
 * Simple in-memory key provider for single-tenant applications
 */
export class SimpleKeyProvider implements KeyProvider {
  private signingKey: SigningKey;
  private verificationKey: VerificationKey;

  constructor(secret: string, algorithm: 'HS256' | 'RS256' = 'HS256', kid: string = 'default') {
    this.signingKey = {
      kid,
      algorithm,
      key: secret,
    };

    this.verificationKey = {
      algorithm,
      key: secret,
    };
  }

  async getSigningKey(_kid?: string): Promise<SigningKey> {
    return this.signingKey;
  }

  async getVerificationKey(_kid: string): Promise<VerificationKey> {
    return this.verificationKey;
  }
}

/**
 * Rotating key provider with multiple keys
 */
export class RotatingKeyProvider implements KeyProvider {
  private keys: Map<string, { signing: SigningKey; verification: VerificationKey }>;
  private currentKid: string;

  constructor(initialKey: { kid: string; secret: string; algorithm: 'HS256' | 'RS256' }) {
    this.keys = new Map();
    this.currentKid = initialKey.kid;

    this.addKey(initialKey.kid, initialKey.secret, initialKey.algorithm);
  }

  /**
   * Add a new key to the rotation
   */
  addKey(kid: string, secret: string, algorithm: 'HS256' | 'RS256'): void {
    this.keys.set(kid, {
      signing: { kid, algorithm, key: secret },
      verification: { algorithm, key: secret },
    });
  }

  /**
   * Set the current signing key
   */
  setCurrentKey(kid: string): void {
    if (!this.keys.has(kid)) {
      throw new Error(`Key with kid "${kid}" not found`);
    }
    this.currentKid = kid;
  }

  /**
   * Remove an old key from rotation
   */
  removeKey(kid: string): void {
    if (kid === this.currentKid) {
      throw new Error('Cannot remove the current signing key');
    }
    this.keys.delete(kid);
  }

  async getSigningKey(kid?: string): Promise<SigningKey> {
    const keyId = kid ?? this.currentKid;
    const keyPair = this.keys.get(keyId);

    if (!keyPair) {
      throw new Error(`Signing key with kid "${keyId}" not found`);
    }

    return keyPair.signing;
  }

  async getVerificationKey(kid: string): Promise<VerificationKey> {
    const keyPair = this.keys.get(kid);

    if (!keyPair) {
      throw new Error(`Verification key with kid "${kid}" not found`);
    }

    return keyPair.verification;
  }

  /**
   * Get all available key IDs
   */
  getKeyIds(): string[] {
    return Array.from(this.keys.keys());
  }
}

/**
 * Multi-tenant key provider
 */
export class MultiTenantKeyProvider implements KeyProvider {
  private tenants: Map<string, KeyProvider>;

  constructor() {
    this.tenants = new Map();
  }

  /**
   * Register a tenant with its key provider
   */
  registerTenant(tenantId: string, keyProvider: KeyProvider): void {
    this.tenants.set(tenantId, keyProvider);
  }

  /**
   * Unregister a tenant
   */
  unregisterTenant(tenantId: string): void {
    this.tenants.delete(tenantId);
  }

  async getSigningKey(kid?: string): Promise<SigningKey> {
    if (!kid) {
      throw new Error('kid is required for multi-tenant key provider');
    }

    const [tenantId] = kid.split(':');
    const provider = this.tenants.get(tenantId);

    if (!provider) {
      throw new Error(`No key provider registered for tenant "${tenantId}"`);
    }

    return provider.getSigningKey(kid);
  }

  async getVerificationKey(kid: string): Promise<VerificationKey> {
    const [tenantId] = kid.split(':');
    const provider = this.tenants.get(tenantId);

    if (!provider) {
      throw new Error(`No key provider registered for tenant "${tenantId}"`);
    }

    return provider.getVerificationKey(kid);
  }
}
