# Contributing to @periodic/tungsten

Thank you for your interest in contributing! This document provides guidelines for contributing to the project.

## Code of Conduct

Be respectful, inclusive, and professional in all interactions.

## Getting Started

1. Fork the repository
2. Clone your fork: `git clone https://github.com/your-username/tungsten.git`
3. Install dependencies: `npm install`
4. Create a branch: `git checkout -b feature/your-feature-name`

## Development Workflow

### Running Tests

```bash
npm test                 # Run tests once
npm run test:watch       # Run tests in watch mode
npm run test:coverage    # Generate coverage report
```

### Type Checking

```bash
npm run type-check
```

### Linting

```bash
npm run lint           # Check for issues
npm run lint:fix       # Auto-fix issues
```

### Building

```bash
npm run build          # Build ESM + CJS output
```

## Pull Request Process

1. **Create an Issue First**: Discuss major changes before implementing
2. **Write Tests**: All new features must include tests
3. **Update Documentation**: Update README and JSDoc comments
4. **Follow Code Style**: Run `npm run lint:fix` before committing
5. **Ensure Tests Pass**: Run `npm test` locally
6. **Write Clear Commit Messages**: Follow conventional commits format

### Commit Message Format

```
feat: add TOTP verification window option
fix: prevent timing attack in API key verification
docs: update JWT signing examples
test: add edge cases for password hashing
```

## Security Guidelines

This is a security-focused library. Follow these rules:

### Cryptographic Operations

- Use timing-safe comparisons for all verification operations
- Never log or expose secrets in error messages
- Use constant-time operations where applicable
- Follow OWASP guidelines for authentication

### Code Quality

- **Strict TypeScript**: No `any` types allowed
- **No Side Effects**: All functions should be pure where possible
- **Error Handling**: Never suppress errors, always throw with clear messages
- **Input Validation**: Validate all inputs at function boundaries

### Testing Requirements

- Minimum 80% code coverage
- Test happy paths and edge cases
- Test security-critical scenarios (timing attacks, replay attacks, etc.)
- Include integration tests for key rotation scenarios

## Documentation Requirements

All public APIs must include:

- JSDoc comments with parameter descriptions
- Usage examples in README
- TypeScript type definitions
- Security considerations where applicable

Example:

```typescript
/**
 * Hash a password using Argon2id
 * 
 * Uses secure defaults: memory cost 64MB, time cost 3, parallelism 4.
 * Performs constant-time verification to prevent timing attacks.
 * 
 * @param password - Plain text password (max 128 characters)
 * @returns Promise resolving to Argon2id hash
 * @throws {Error} If password is empty or exceeds maximum length
 * 
 * @example
 * ```ts
 * const hash = await hashPassword('MySecurePassword123!');
 * ```
 */
export async function hashPassword(password: string): Promise<string>
```

## Adding New Features

1. **Propose**: Open an issue describing the feature
2. **Design**: Discuss API design and security implications
3. **Implement**: Write code following security guidelines
4. **Test**: Achieve 80%+ coverage with security tests
5. **Document**: Update README, add examples, write JSDoc
6. **Submit**: Create pull request with clear description

## Security Vulnerability Reporting

**DO NOT** open public issues for security vulnerabilities.

Email security concerns to: security@periodic.dev

Include:
- Description of the vulnerability
- Steps to reproduce
- Potential impact
- Suggested fix (if any)

## License

By contributing, you agree that your contributions will be licensed under the MIT License.
