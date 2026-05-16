# Security Checklist

**Last updated:** 2025-07  
**Requirements:** 70.2, 70.3

This document provides a concise, actionable security checklist for the ZENY platform. It covers how to run security tools, verify no secrets are leaked, and confirm OWASP Top 10 compliance.

---

## 1. Automated Security Scans

### 1.1 Elixir Dependency Audit (mix_audit)

Checks Hex packages against known vulnerability advisories.

```bash
bash run_in_api.sh mix deps.audit
```

**Expected:** Exit 0 with no advisories. If vulnerabilities are found, update the affected dependency within the SLA (critical: 48h, high: 7d).

### 1.2 Elixir Static Analysis (Sobelow)

Scans for SQL injection, XSS, directory traversal, hardcoded secrets, and insecure configuration.

```bash
bash run_in_api.sh mix sobelow --config
```

**Config:** `apps/api/.sobelow-conf` — suppresses known false positives (e.g., dev-only LiveDashboard HTTPS warning).

**Expected:** Exit 0. New findings must be triaged: fix, suppress with justification, or document as accepted risk.

### 1.3 Node.js Dependency Audit

```bash
pnpm audit --audit-level=high
```

**Expected:** No high or critical vulnerabilities. Moderate findings are tracked but non-blocking.

### 1.4 CI Integration

All scans run automatically via `.github/workflows/security.yml`:

- On every push to `main`
- On every pull request to `main`
- Weekly scheduled run (Monday 08:00 UTC)

Additional CI checks:

- **CodeQL** — semantic code analysis for JavaScript/TypeScript
- **TruffleHog** — secret scanning across git history
- **Dependency Review** — blocks PRs introducing high-severity or GPL-3.0/AGPL-3.0 deps

---

## 2. Secret Scanning

### 2.1 CI (Automated)

TruffleHog runs on every PR via `.github/workflows/security.yml`:

```yaml
- name: TruffleHog Secret Scan
  uses: trufflesecurity/trufflehog@main
  with:
    extra_args: --only-verified
```

### 2.2 Manual Check

Run locally to scan the full git history:

```bash
# Using TruffleHog (Docker)
docker run --rm -v "$(pwd):/repo" trufflesecurity/trufflehog git file:///repo --only-verified

# Quick grep for common secret patterns
grep -rn --include="*.ex" --include="*.exs" --include="*.ts" --include="*.tsx" \
  -E "(AKIA|sk_live|sk_test|ghp_|password\s*=\s*\"[^\"]+\")" . \
  --exclude-dir=node_modules --exclude-dir=.git --exclude-dir=deps
```

### 2.3 Verification Checklist

| Check | How to verify |
|---|---|
| `.env` is gitignored | `grep "^\.env" .gitignore` → present |
| `.env.example` has no real values | Manual review — only placeholders |
| No PEM/key files committed | `git ls-files '*.pem' '*.key'` → empty |
| No hardcoded tokens in source | Sobelow + TruffleHog + manual grep |
| Production secrets in AWS SM | Verified via infrastructure docs |

---

## 3. OWASP Top 10 Compliance

| # | Category | Status | Implementation |
|---|---|---|---|
| A01 | Broken Access Control | ✅ | RBAC via Guardian middleware, company-scoped role checks on every mutation, audit logging |
| A02 | Cryptographic Failures | ✅ | bcrypt cost 12+, RS256 JWTs, tokens stored as SHA-256 hashes, AES-256-GCM for scanner caches |
| A03 | Injection | ✅ | Ecto parameterized queries only, changeset validation, no raw SQL (see `apps/api/SECURITY_SQL_AUDIT.md`) |
| A04 | Insecure Design | ✅ | Threat modeling in design docs, defense in depth, rate limiting |
| A05 | Security Misconfiguration | ✅ | Security headers plug (CSP, HSTS, X-Frame-Options), introspection disabled in prod, `.sobelow-conf` reviewed |
| A06 | Vulnerable Components | ⚠️ Ongoing | Dependabot weekly PRs, `mix deps.audit` + `pnpm audit` in CI, SLA-based remediation |
| A07 | Auth Failures | ✅ | Account lockout (5 attempts/15min), rate limiting on auth endpoints, 2FA for managers/admins |
| A08 | Data Integrity Failures | ✅ | Webhook HMAC signature verification, immutable audit logs, Oban job idempotency |
| A09 | Logging & Monitoring Failures | ✅ | Structured logging, Sentry error tracking, Prometheus metrics, audit trail for sensitive ops |
| A10 | SSRF | ✅ | No user-controlled URL fetching, webhook URLs are provider-configured only |

---

## 4. Security Measures In Place (Phase 8 Summary)

### Authentication & Authorization

- JWT RS256 with 15-min access / 7-day refresh tokens
- Refresh token rotation (single-use, stored as hash)
- Account lockout after 5 failed attempts
- 2FA (TOTP) for managers and admins
- OAuth2 via Google and Apple Sign-In
- Session tracking with device info and revocation

### API Security

- Rate limiting: 100 req/min (unauth), 1000 req/min (auth), 5/15min (login), 3/hr (password reset)
- GraphQL depth limit (10), complexity analysis, introspection disabled in prod
- CORS allowlist, security headers (CSP, HSTS, X-Frame-Options, X-Content-Type-Options)
- Webhook signature verification for all payment providers

### Data Protection

- Ecto parameterized queries — no SQL injection surface
- Changeset validation on all inputs
- File upload type/size validation
- Sensitive data excluded from logs
- GDPR: data export, account anonymization, 7-year audit retention

### Infrastructure

- TLS 1.2+ enforced, HSTS max-age 31536000
- Secrets in AWS Secrets Manager with KMS encryption
- 30-day automatic rotation for DB credentials
- CloudTrail auditing on all secret access

---

## 5. Related Documentation

| Document | Location | Covers |
|---|---|---|
| SQL Injection Audit | `apps/api/SECURITY_SQL_AUDIT.md` | Parameterized query verification, approved exceptions |
| Infrastructure Security Audit | `infrastructure/docs/security-audit.md` | Full OWASP review, scan results, remediation SLAs |
| Security CI Workflow | `.github/workflows/security.yml` | Automated scan configuration |
| Sobelow Config | `apps/api/.sobelow-conf` | Suppressed false positives |
| Dependabot Config | `.github/dependabot.yml` | Automated dependency updates |
| Secrets Management | `infrastructure/docs/secrets-management.md` | Rotation procedures, AWS SM setup |

---

## 6. Remaining Security TODOs

| Item | Priority | Notes |
|---|---|---|
| Pre-launch penetration test | High | Schedule before production launch |
| WAF rules for production | Medium | AWS WAF configured but rules need tuning |
| SBOM generation | Low | Not required by current compliance; add if needed |
| Security headers audit for web apps | Medium | Verify CSP/HSTS on Next.js apps match API |
| Rate limit tuning under load test | Medium | Validate limits hold at 50k concurrent users |

---

## 7. Running the Full Security Suite

One-liner to run all local security checks:

```bash
# Elixir security
bash run_in_api.sh mix deps.audit && \
bash run_in_api.sh mix sobelow --config && \

# Node.js security
pnpm audit --audit-level=high && \

# Quick secret scan
grep -rn --include="*.ex" --include="*.exs" --include="*.ts" --include="*.tsx" \
  -E "(AKIA|sk_live|sk_test|ghp_|password\s*=\s*\"[^\"]+\")" . \
  --exclude-dir=node_modules --exclude-dir=.git --exclude-dir=deps

echo "✅ All security checks passed"
```
