# Authentication

> **Status**: stub — to be expanded after Phase 2 GraphQL schema is documented.

## Auth lanes

ZENY has two completely separate authentication lanes. Never mix them.

### 1. User JWT (access + refresh)

- **Algorithm**: RS256 (asymmetric — never HS256)
- **Access token TTL**: 15 minutes
- **Refresh token TTL**: 7 days (stored as hash in DB)
- **Header**: `Authorization: Bearer <access_token>`
- **Applies to**: all GraphQL mutations and queries except `register` and `login`

### 2. Scanner token

- **Format**: short alphanumeric, max 8 chars (e.g. `DOOR1`)
- **Scope**: single event + time window
- **Storage**: hashed (SHA-256) in DB — never plaintext
- **Header**: `X-Scanner-Token: <token>`
- **Applies to**: `/api/scanner/*` REST endpoints only
- **Cannot access**: any user account endpoint

## Supported methods

- Email + password (bcrypt cost ≥ 12)
- Google OAuth2
- Apple Sign In
- SMS OTP (phone verification)
- TOTP 2FA

## Planned content

- Full OAuth2 flow diagrams
- Token refresh flow
- 2FA setup and verification flow
- Session management and revocation
- Scanner token lifecycle (issue → activate → revoke)

## Reference

Auth conventions: `.kiro/steering/security-rules.md`
Scanner behaviour: `SCANNER_BEHAVIOUR.md`
