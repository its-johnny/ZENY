# Security Audit - Phase 8: Security Hardening

This document describes all security measures implemented in Phase 8 (Tasks 52-61),
how to run the security audit tests, known limitations, and the secrets management checklist.

## Overview

Phase 8 implements defense-in-depth security across the ZENY API. The following
security layers are active in production:

| Layer | Implementation | Requirements |
|-------|---------------|--------------|
| Rate Limiting | Hammer + Redis | 17.1-17.7 |
| Anti-Scraping | Honeypot + Bot Detection + IP Blocking | 26.1-26.7 |
| Input Validation | Zeny.Validation + Zeny.Sanitization | 22.4, 61.1-61.7, 69.1-69.7 |
| Security Headers | ZenyWeb.Plugs.SecurityHeaders | 23.1, 23.5, 23.6, 25.4 |
| HTTPS/TLS | Phoenix SSL + ForceSSL plug | 25.1-25.7 |
| File Upload Security | Zeny.FileSecurity | 23.4, 69.6, 69.7 |
| Secrets Management | Zeny.Secrets + Zeny.LogSanitizer | 20.7, 72.1-72.7 |
| SQL Injection Prevention | Ecto parameterized queries | 22.1-22.5 |
| XSS Protection | CSP headers + HTML sanitization | 23.1-23.3 |
| CSRF Protection | SameSite cookies + Bearer token auth | 24.1, 24.7 |

---

## Security Measures Detail

### Task 52: Rate Limiting

**Module**: `ZenyWeb.Plugs.RateLimit`, `Zeny.RateLimiter`

**Implementation**:
- Hammer library with Redis backend for distributed rate limiting
- Identifies requesters by `user_id` (authenticated) or IP address (unauthenticated)
- Returns HTTP 429 with `Retry-After` header when limit exceeded
- Adds `X-RateLimit-Limit`, `X-RateLimit-Remaining`, `X-RateLimit-Reset` headers

**Rate Limit Tiers**:

| Endpoint Type | Unauthenticated | Authenticated | SUPERADMIN |
|--------------|-----------------|---------------|------------|
| General API | 100/min | 1000/min | 5000/min |
| Authentication | 5/15min | 5/15min | 5/15min |
| Password Reset | 3/hour | 3/hour | 3/hour |
| Phone Verification | 3/5min | 3/5min | 3/5min |
| File Upload | N/A | 10/min | 10/min |
| Search | 30/min | 100/min | 100/min |

**Test Coverage**: `test/zeny_web/plugs/rate_limit_test.exs`, `test/zeny_web/plugs/rate_limit_property_test.exs`

---

### Task 53: Anti-Scraping Measures

**Modules**: `ZenyWeb.Plugs.BotDetection`, `ZenyWeb.Plugs.SuspiciousActivityMonitor`, `ZenyWeb.Resolvers.AuthResolver` (honeypot)

**Implementation**:
- **Honeypot fields**: Hidden `website` field in registration. If filled, returns fake success response silently.
- **Bot detection**: Validates User-Agent header; blocks curl, wget, python-requests, scrapy, Go-http-client, Java, libwww-perl, HTTPie, okhttp.
- **Suspicious activity monitoring**: Tracks rapid sequential requests per IP using Redis. Temporarily blocks IPs exceeding thresholds.

**Blocked User-Agent Patterns**: `curl`, `wget`, `python-requests`, `scrapy`, `go-http-client`, `java/`, `libwww-perl`, `httpie`, `okhttp`

**Test Coverage**: `test/zeny_web/plugs/bot_detection_test.exs`, `test/zeny_web/resolvers/auth_resolver_honeypot_test.exs`, `test/zeny_web/plugs/suspicious_activity_monitor_test.exs`

---

### Task 54: Input Validation and Sanitization

**Modules**: `Zeny.Validation`, `Zeny.Sanitization`, `ZenyWeb.Plugs.RequestValidator`

**Implementation**:
- **Email validation**: RFC 5322 format check
- **Phone validation**: E.164 format check
- **URL validation**: HTTP/HTTPS scheme required
- **Password strength**: Minimum 8 chars, uppercase, lowercase, digit required
- **String sanitization**: Removes null bytes (`\0`), control characters (codepoints 1-31, 127), trims whitespace
- **HTML sanitization**: Whitelist-based (b, i, em, strong, p, br, ul, ol, li, a); strips all attributes except `href` on `<a>` tags; rejects `javascript:` URLs
- **Request validation**: Content-Type check, invalid JSON rejection, 10MB body limit

**Test Coverage**: `test/zeny/validation_test.exs`, `test/zeny/sanitization_test.exs`, `test/zeny/validation_property_test.exs`, `test/zeny/sanitization_property_test.exs`

---

### Task 55: Security Headers

**Module**: `ZenyWeb.Plugs.SecurityHeaders`

**Headers Set on Every Response**:

| Header | Value |
|--------|-------|
| `Content-Security-Policy` | `default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval' https://cdn.jsdelivr.net; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data: https:; connect-src 'self' wss: https:; frame-ancestors 'none'; base-uri 'self'; form-action 'self';` |
| `X-Content-Type-Options` | `nosniff` |
| `X-Frame-Options` | `DENY` |
| `X-XSS-Protection` | `1; mode=block` |
| `Referrer-Policy` | `strict-origin-when-cross-origin` |
| `Permissions-Policy` | `geolocation=(), microphone=(), camera=()` |
| `Strict-Transport-Security` | `max-age=31536000; includeSubDomains` (production only) |

**Test Coverage**: `test/zeny_web/plugs/security_headers_test.exs`

---

### Task 56: HTTPS and Transport Security

**Module**: `ZenyWeb.Plugs.ForceSSL`, Phoenix endpoint SSL configuration

**Implementation**:
- HTTPS endpoint with strong cipher suite
- TLS 1.2 and 1.3 only (weak ciphers disabled)
- HTTP → HTTPS redirect via ForceSSL plug
- Valid SSL certificates from trusted CA
- Automatic certificate renewal (configured in deployment)

**Test Coverage**: `test/zeny_web/plugs/force_ssl_test.exs`

---

### Task 57: File Upload Security

**Module**: `Zeny.FileSecurity`

**Implementation**:
- **MIME type validation**: Inspects magic bytes (binary signature) and verifies they match the declared `Content-Type`. Prevents disguising executables as images.
- **Executable detection**: Checks for ELF, PE, Mach-O, shell scripts (`#!/`), PHP (`<?php`), ASP (`<%@`), HTML with scripts.
- **Malware scanning**: Lightweight signature-based scan for EICAR test string, common exploit patterns (eval/base64, PowerShell cradles, webshells).

**Supported MIME Types**: `image/jpeg`, `image/png`, `image/webp`, `image/svg+xml`

**Test Coverage**: `test/zeny/storage/file_security_test.exs`, `test/zeny/storage/file_security_property_test.exs`

---

### Task 58: Secrets Management

**Modules**: `Zeny.Secrets`, `Zeny.LogSanitizer`, `Zeny.LogFilter`

**Implementation**:
- All secrets loaded from environment variables (never hardcoded)
- AWS Secrets Manager and HashiCorp Vault backends supported
- Secrets cached in ETS with AES-256-GCM encryption at rest
- Secret access audited via structured logging (key name only, never value)
- `Zeny.LogSanitizer` redacts passwords, tokens, API keys from all log output
- `Zeny.LogFilter` applied as Logger backend filter

**Redacted Fields**: `password`, `token`, `secret`, `api_key`, `auth_token`, `private_key`, `access_key`, `client_secret`, `passwd`, `pwd`, `authorization`, `encryption_key`, `webhook_secret`, and more.

**Test Coverage**: `test/zeny/secrets_test.exs`, `test/zeny/log_sanitizer_test.exs`

---

### Task 59: SQL Injection Prevention

**Implementation**:
- All database queries use Ecto, which automatically parameterizes queries
- Ecto changesets validate all user input before database operations
- No raw SQL in application code (only in approved migrations)
- Dynamic queries built with Ecto's query composition API

**Test Coverage**: `test/zeny/security/sql_injection_test.exs`

---

### Task 60: XSS Protection

**Implementation**:
- CSP headers restrict script execution (Task 55)
- `Zeny.Sanitization.sanitize_html/1` strips unsafe HTML tags and attributes
- Only whitelisted tags allowed: `b`, `i`, `em`, `strong`, `p`, `br`, `ul`, `ol`, `li`, `a`
- `javascript:` URLs rejected in `href` attributes
- React (frontend) escapes all user content by default
- DOMPurify used on frontend for HTML input

**Test Coverage**: `test/zeny/sanitization_test.exs`, `test/zeny/sanitization_property_test.exs`

---

### Task 61: CSRF Protection

**Implementation**:
- GraphQL mutations require `Authorization: Bearer <token>` header — browsers never automatically send custom headers cross-origin, making CSRF impossible
- Phoenix session cookie uses `SameSite=Strict` (configured in `endpoint.ex`)
- Refresh token cookie uses `HttpOnly; SameSite=Strict`
- Mobile apps use Bearer token authentication (not vulnerable to CSRF per Requirement 24.7)
- CORS configured to allow only trusted origins

---

## Running the Security Audit Tests

### Run all security tests

```bash
# From the api directory
mix test test/zeny_web/security/
mix test test/zeny/security/
mix test test/zeny_web/plugs/
```

### Run the full security audit suite

```bash
mix test test/zeny_web/security/security_audit_test.exs --trace
```

### Run all Phase 8 security tests

```bash
mix test \
  test/zeny_web/security/security_audit_test.exs \
  test/zeny/security/sql_injection_test.exs \
  test/zeny_web/plugs/rate_limit_test.exs \
  test/zeny_web/plugs/rate_limit_property_test.exs \
  test/zeny_web/plugs/security_headers_test.exs \
  test/zeny_web/plugs/bot_detection_test.exs \
  test/zeny_web/plugs/suspicious_activity_monitor_test.exs \
  test/zeny_web/plugs/force_ssl_test.exs \
  test/zeny_web/resolvers/auth_resolver_honeypot_test.exs \
  test/zeny/sanitization_test.exs \
  test/zeny/sanitization_property_test.exs \
  test/zeny/validation_test.exs \
  test/zeny/validation_property_test.exs \
  test/zeny/storage/file_security_test.exs \
  test/zeny/storage/file_security_property_test.exs \
  test/zeny/secrets_test.exs \
  test/zeny/log_sanitizer_test.exs
```

### Run with verbose output

```bash
mix test test/zeny_web/security/security_audit_test.exs --trace --seed 0
```

### Run only integration tests

```bash
mix test --only integration
```

---

## Secrets Management Checklist

### What MUST NEVER be committed to version control

- [ ] Database passwords (`DATABASE_URL`, `DB_PASSWORD`)
- [ ] JWT signing keys (`GUARDIAN_SECRET_KEY`, private key files)
- [ ] Redis passwords (`REDIS_URL` with credentials)
- [ ] AWS credentials (`AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`)
- [ ] Stripe API keys (`STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`)
- [ ] Twilio credentials (`TWILIO_AUTH_TOKEN`, `TWILIO_ACCOUNT_SID`)
- [ ] OAuth client secrets (`GOOGLE_CLIENT_SECRET`, `APPLE_CLIENT_SECRET`)
- [ ] Encryption keys (`ENCRYPTION_KEY`, `SECRET_KEY_BASE`)
- [ ] Vault tokens (`VAULT_TOKEN`)
- [ ] Any `.env` files (only `.env.example` with placeholder values)
- [ ] SSL private key files (`*.key`, `*.pem`)
- [ ] Any file containing real API keys or passwords

### Environment variable template

See `.env.example` in the repository root for the complete list of required
environment variables with placeholder values.

### Secret rotation procedure

1. Generate new secret value
2. Update in AWS Secrets Manager or HashiCorp Vault
3. Call `Zeny.Secrets.refresh("SECRET_KEY_NAME")` to invalidate cache
4. Monitor logs for any access errors
5. Revoke old secret after confirming new one works

---

## Known Limitations and Future Improvements

### Current Limitations

1. **Malware scanning**: The current implementation uses lightweight signature-based scanning. A production deployment should integrate a dedicated AV service (e.g., ClamAV via sidecar container) for comprehensive malware detection.

2. **Rate limiting in tests**: Tests use an ETS-backed rate limiter (`Zeny.TestRateLimiter`) instead of Redis. The Redis backend is used in staging and production.

3. **HSTS header**: The `Strict-Transport-Security` header is only set in production (`Mix.env() == :prod`). This is intentional to avoid locking browsers to HTTPS during local development.

4. **CSP `unsafe-inline` and `unsafe-eval`**: The current CSP allows `unsafe-inline` and `unsafe-eval` for scripts to support the Phoenix LiveDashboard and development tools. A future improvement would be to use nonces or hashes instead.

5. **Bot detection**: The current User-Agent blocklist covers common scrapers but is not exhaustive. A more sophisticated solution would use behavioral analysis (request patterns, timing, etc.).

6. **Suspicious activity monitoring**: The current implementation uses Redis counters. A production deployment should integrate with a dedicated WAF (Web Application Firewall) for more sophisticated threat detection.

### Future Improvements

- [ ] Integrate ClamAV for comprehensive malware scanning (Task 57.2)
- [ ] Replace `unsafe-inline`/`unsafe-eval` in CSP with nonces
- [ ] Add CAPTCHA integration for authentication after failed attempts (Requirement 2.3)
- [ ] Implement behavioral bot detection beyond User-Agent matching
- [ ] Add WAF integration (AWS WAF, Cloudflare) for DDoS protection
- [ ] Implement certificate pinning for mobile apps
- [ ] Add security.txt file at `/.well-known/security.txt`
- [ ] Implement subresource integrity (SRI) for CDN-hosted assets
- [ ] Add automated dependency vulnerability scanning (mix audit)

---

## Security Contact

For security vulnerabilities, please follow responsible disclosure:
- Email: security@zeny.es
- Do not open public GitHub issues for security vulnerabilities
- Allow 90 days for remediation before public disclosure
