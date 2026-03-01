# Quick Start Guide

## Basic Authentication Flow

### 1. Setup Key Provider

```typescript
import { SimpleKeyProvider } from '@periodic/tungsten';

const keyProvider = new SimpleKeyProvider(
  process.env.JWT_SECRET, // Min 32 characters
  'HS256',
  'main-key'
);
```

### 2. User Registration

```typescript
import { hashPassword } from '@periodic/tungsten';

// Hash password on registration
const passwordHash = await hashPassword(userPassword);

// Store in database
await db.users.create({
  email: user.email,
  passwordHash,
});
```

### 3. User Login

```typescript
import { verifyPassword, signAccessToken } from '@periodic/tungsten';

// Verify password
const user = await db.users.findOne({ email });
const valid = await verifyPassword(password, user.passwordHash);

if (!valid) {
  throw new Error('Invalid credentials');
}

// Create access token
const accessToken = await signAccessToken(
  { sub: user.id, email: user.email },
  {
    expiresIn: '15m',
    issuer: 'api.example.com',
    keyProvider,
  }
);

// Create refresh token
const refreshToken = await signAccessToken(
  { sub: user.id, type: 'refresh' },
  {
    expiresIn: '7d',
    keyProvider,
  }
);

return { accessToken, refreshToken };
```

### 4. Verify Tokens

```typescript
import { verifyAccessToken } from '@periodic/tungsten';

const payload = await verifyAccessToken(token, {
  keyProvider,
  issuer: 'api.example.com',
});

console.log('User ID:', payload.sub);
```

### 5. Refresh Tokens

```typescript
import { rotateRefreshToken } from '@periodic/tungsten';

const { accessToken, refreshToken } = await rotateRefreshToken(
  oldRefreshToken,
  { keyProvider }
);
```

## API Key Authentication

```typescript
import { generateApiKey, hashApiKey, verifyApiKey } from '@periodic/tungsten';

// Generate for user
const apiKey = generateApiKey({ prefix: 'sk_live_' });
const hash = hashApiKey(apiKey);

// Store hash, show key to user once
await db.apiKeys.create({ userId, hash });

// Later: verify incoming key
const storedKey = await db.apiKeys.findOne({ userId });
const valid = verifyApiKey(incomingKey, storedKey.hash);
```

## Two-Factor Authentication

```typescript
import { generateTOTPSecret, generateTOTP, verifyTOTP } from '@periodic/tungsten';

// Setup: generate secret
const secret = generateTOTPSecret();
const qrCodeUrl = `otpauth://totp/MyApp:user@example.com?secret=${secret}`;

// Store secret
await db.users.update({ id: userId }, { totpSecret: secret });

// Verification: check user's code
const result = verifyTOTP(userCode, user.totpSecret);
if (!result.valid) {
  throw new Error('Invalid 2FA code');
}
```

## Webhook Signing

```typescript
import { signPayload, verifySignature } from '@periodic/tungsten';

// Sender: sign webhook
const payload = { event: 'payment.success', amount: 100 };
const signature = signPayload(payload, webhookSecret);

// Send with signature header
fetch(webhookUrl, {
  method: 'POST',
  body: JSON.stringify(payload),
  headers: {
    'X-Signature': signature,
  },
});

// Receiver: verify
const valid = verifySignature(
  receivedPayload,
  req.headers['x-signature'],
  webhookSecret
);
```

## Next Steps

- Read the full [README.md](./README.md)
- Review [Security Best Practices](./README.md#security-best-practices)
- Check [API Reference](./README.md#api-reference)
