---
inclusion: auto
---

# Security Rules for ZENY

These are non-negotiable. Every agent must follow them on every change.

## Passwords

- bcrypt with cost factor >= 12 — always use `Bcrypt.hash_pwd_salt/1`
- Never log passwords, tokens, or secrets
- Never return password_hash in any API response

## JWT Tokens

- Sign with RS256 — never HS256 in production
- Access token TTL: 15 minutes
- Refresh token TTL: 7 days
- Store refresh tokens as bcrypt hashes in DB — never plaintext
- Blacklist tokens in Redis on logout

## Database

- All queries via Ecto parameterized — no string interpolation in queries
- No raw SQL in application code except approved migrations
- Foreign key constraints on all relationships
- Sensitive columns (secrets, backup codes) encrypted at rest

## API Security

- Rate limit all auth endpoints: 5 attempts / 15 minutes per IP
- Rate limit password reset: 3 attempts / hour per email
- GraphQL introspection disabled in production
- GraphQL query depth limit: 10
- All mutations require authentication except `register` and `login`
- Validate and sanitize all string inputs

## Audit Logging

Log BEFORE execution for:
- Login / logout
- Password change or reset
- Role assignment or removal
- Company creation
- Event publication
- Account deletion
- 2FA enable/disable
- Any backoffice privileged mutation

## Scanner Tokens

- Scanner tokens are a separate auth lane — never mix with user JWTs
- Scanner tokens are scoped to a single event
- Store scanner token hashes in DB — never plaintext
- Every scan attempt produces an audit log entry

## File Uploads

- Validate MIME type server-side — never trust client Content-Type
- Validate file size before processing
- Strip EXIF metadata from images
- Never serve uploaded files from the same origin as the API
