# Installation Guide

## Requirements

- Node.js >= 18.0.0
- npm >= 9.0.0 (or yarn/pnpm equivalent)

## NPM

```bash
npm install @periodic/tungsten
```

## Yarn

```bash
yarn add @periodic/tungsten
```

## PNPM

```bash
pnpm add @periodic/tungsten
```

## Verification

Verify the installation:

```bash
npm list @periodic/tungsten
```

## TypeScript Configuration

If using TypeScript, ensure your `tsconfig.json` includes:

```json
{
  "compilerOptions": {
    "moduleResolution": "bundler",
    "esModuleInterop": true,
    "strict": true
  }
}
```

## Import Syntax

### ESM

```typescript
import { signAccessToken, hashPassword } from '@periodic/tungsten';
```

### CommonJS

```javascript
const { signAccessToken, hashPassword } = require('@periodic/tungsten');
```

## Peer Dependencies

None. All required dependencies are bundled.

## Next Steps

See [QUICKSTART.md](./QUICKSTART.md) for usage examples.
