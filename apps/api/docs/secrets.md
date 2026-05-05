# Secrets Management

This document describes how the ZENY API manages secrets and sensitive configuration values.

## Guiding Principles

1. **Never commit secrets** — No secret value should ever appear in version control.
2. **Environment variables are the source of truth** — All secrets are loaded from environment variables at runtime.
3. **Least privilege** — Each service only has access to the secrets it needs.
4. **Audit everything** — Every secret access is logged (key name only, never the value).
5. **Encrypt at rest** — Secrets cached in-process are encrypted using `ENCRYPTION_KEY`.

---

## Required Environment Variables

### Core Application

| Variable | Description | Example |
|---|---|---|
| `SECRET_KEY_BASE` | Phoenix endpoint signing key (64+ bytes) | `mix phx.gen.secret` |
| `ENCRYPTION_KEY` | 32-byte base64 key for encrypting cached secrets | `openssl rand -base64 32` |

### Database

| Variable | Description | Example |
|---|---|---|
| `DATABASE_URL` | PostgreSQL connection URL | `ecto://user:pass@host/db` |
| `DATABASE_POOL_SIZE` | Connection pool size | `10` |

### Authentication / JWT

| Variable | Description | Example |
|---|---|---|
| `JWT_SECRET` | HMAC secret (HS256) or used as fallback | random 64-char string |
| `JWT_PRIVATE_KEY` | RSA private key PEM (RS256) | PEM string |
| `JWT_PUBLIC_KEY` | RSA public key PEM (RS256) | PEM string |
| `JWT_ACCESS_TOKEN_TTL` | Access token TTL in seconds | `900` |
| `JWT_REFRESH_TOKEN_TTL` | Refresh token TTL in seconds | `604800` |

### Redis

| Variable | Description | Example |
|---|---|---|
| `REDIS_URL` | Redis connection URL | `redis://localhost:6379/0` |
| `REDIS_POOL_SIZE` | Connection pool size | `5` |

### Email (SMTP)

| Variable | Description | Example |
|---|---|---|
| `SMTP_HOST` | SMTP relay hostname | `smtp.sendgrid.net` |
| `SMTP_PORT` | SMTP port | `587` |
| `SMTP_USERNAME` | SMTP username / API key | `apikey` |
| `SMTP_PASSWORD` | SMTP password | `SG.xxx` |
| `SMTP_FROM_EMAIL` | Sender email address | `noreply@zeny.es` |
| `SMTP_FROM_NAME` | Sender display name | `ZENY` |

### SMS (Twilio)

| Variable | Description | Example |
|---|---|---|
| `TWILIO_ACCOUNT_SID` | Twilio account SID | `ACxxx` |
| `TWILIO_AUTH_TOKEN` | Twilio auth token | `xxx` |
| `TWILIO_PHONE_NUMBER` | Twilio sender phone number | `+15005550006` |

### OAuth Providers

| Variable | Description | Example |
|---|---|---|
| `GOOGLE_CLIENT_ID` | Google OAuth client ID | `xxx.apps.googleusercontent.com` |
| `GOOGLE_CLIENT_SECRET` | Google OAuth client secret | `GOCSPX-xxx` |
| `GOOGLE_REDIRECT_URI` | Google OAuth redirect URI | `https://api.zeny.es/auth/google/callback` |
| `APPLE_CLIENT_ID` | Apple Sign-In service ID | `es.zeny.app` |
| `APPLE_TEAM_ID` | Apple developer team ID | `XXXXXXXXXX` |
| `APPLE_KEY_ID` | Apple Sign-In key ID | `XXXXXXXXXX` |
| `APPLE_PRIVATE_KEY_PATH` | Path to Apple `.p8` private key | `priv/cert/apple.p8` |

### File Storage (S3-Compatible)

| Variable | Description | Example |
|---|---|---|
| `S3_BUCKET` | S3 bucket name | `zeny-uploads-prod` |
| `S3_REGION` | AWS region | `eu-west-1` |
| `S3_ACCESS_KEY_ID` | AWS access key ID | `AKIAxxx` |
| `S3_SECRET_ACCESS_KEY` | AWS secret access key | `xxx` |
| `S3_ENDPOINT` | S3-compatible endpoint URL | `https://s3.eu-west-1.amazonaws.com` |

### Payment Providers

| Variable | Description | Example |
|---|---|---|
| `STRIPE_PUBLIC_KEY` | Stripe publishable key | `pk_live_xxx` |
| `STRIPE_SECRET_KEY` | Stripe secret key | `sk_live_xxx` |
| `STRIPE_WEBHOOK_SECRET` | Stripe webhook signing secret | `whsec_xxx` |
| `REDSYS_MERCHANT_CODE` | Redsys merchant code | `123456789` |
| `REDSYS_TERMINAL` | Redsys terminal number | `001` |
| `REDSYS_SECRET_KEY` | Redsys HMAC secret | `xxx` |
| `PAYPAL_CLIENT_ID` | PayPal client ID | `xxx` |
| `PAYPAL_CLIENT_SECRET` | PayPal client secret | `xxx` |
| `PAYPAL_MODE` | PayPal mode | `live` |
| `REVOLUT_API_KEY` | Revolut Pay API key | `xxx` |
| `REVOLUT_MERCHANT_ID` | Revolut merchant ID | `xxx` |

### Search

| Variable | Description | Example |
|---|---|---|
| `MEILISEARCH_URL` | Meilisearch instance URL | `https://search.zeny.es` |
| `MEILISEARCH_API_KEY` | Meilisearch master key | `xxx` |

### SSL / TLS

| Variable | Description | Example |
|---|---|---|
| `SSL_CERT_PATH` | Path to TLS certificate file | `/etc/ssl/certs/zeny.crt` |
| `SSL_KEY_PATH` | Path to TLS private key file | `/etc/ssl/private/zeny.key` |
| `SSL_CA_CERT_PATH` | Path to CA certificate chain | `/etc/ssl/certs/ca-chain.crt` |

### Secrets Management Backend

| Variable | Description | Default |
|---|---|---|
| `SECRETS_BACKEND` | Backend to use: `env`, `aws_secrets_manager`, `vault` | `env` |
| `AWS_REGION` | AWS region for Secrets Manager | `eu-west-1` |
| `AWS_SECRETS_PREFIX` | Prefix for secret names in AWS | `zeny/` |
| `VAULT_URL` | HashiCorp Vault server URL | — |
| `VAULT_TOKEN` | Vault authentication token | — |
| `VAULT_PATH` | Vault KV path for secrets | `secret/zeny` |
| `SECRETS_CACHE_TTL` | In-process cache TTL in seconds | `300` |

### Monitoring

| Variable | Description | Example |
|---|---|---|
| `SENTRY_DSN` | Sentry error tracking DSN | `https://xxx@sentry.io/xxx` |
| `SENTRY_ENVIRONMENT` | Sentry environment tag | `production` |

---

## Secrets Management Backends

### Default: Environment Variables (`SECRETS_BACKEND=env`)

All secrets are read directly from environment variables. This is the default for all environments.

### AWS Secrets Manager (`SECRETS_BACKEND=aws_secrets_manager`)

When enabled, `Zeny.Secrets` fetches secrets from AWS Secrets Manager using the ExAws HTTP client. Secret names are prefixed with `AWS_SECRETS_PREFIX` (default: `zeny/`).

**Required additional variables:** `AWS_REGION`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY` (or IAM instance role).

### HashiCorp Vault (`SECRETS_BACKEND=vault`)

When enabled, `Zeny.Secrets` fetches secrets from Vault's KV v2 API via Finch HTTP client.

**Required additional variables:** `VAULT_URL`, `VAULT_TOKEN`, `VAULT_PATH`.

---

## In-Process Caching

Secrets fetched from AWS or Vault are cached in an ETS table for `SECRETS_CACHE_TTL` seconds (default 5 minutes). Cached values are encrypted using `ENCRYPTION_KEY` (AES-256-GCM) to protect against memory inspection.

To force a refresh of a specific secret:

```elixir
Zeny.Secrets.refresh("MY_SECRET_KEY")
```

---

## Access Policy

The `Zeny.Secrets.AccessPolicy` module enforces which secret categories are accessible in each environment:

| Category | Description |
|---|---|
| `:database` | Database credentials |
| `:jwt` | JWT signing keys |
| `:oauth` | OAuth provider credentials |
| `:payment` | Payment provider API keys |
| `:smtp` | Email credentials |
| `:sms` | SMS provider credentials |
| `:storage` | File storage credentials |
| `:encryption` | Encryption keys |

---

## Security Guidelines

### Never Commit Secrets

- Copy `.env.example` to `.env` and fill in real values locally.
- `.env` is listed in `.gitignore` and must never be committed.
- Never hardcode secrets in source files, config files, or test fixtures.
- Use `mix phx.gen.secret` to generate `SECRET_KEY_BASE`.
- Use `openssl rand -base64 32` to generate `ENCRYPTION_KEY`.

### Key Rotation

1. Generate a new secret value.
2. Update the environment variable in your secrets store (AWS Secrets Manager, Vault, or deployment config).
3. Call `Zeny.Secrets.refresh/1` or restart the application to clear the cache.
4. Revoke the old secret value.

### Certificate Files

Private key files (`.pem`, `.key`, `.p8`) must never be committed to version control. They are excluded by `.gitignore`. In production, mount them via Kubernetes secrets or provide paths via environment variables.

### Audit Trail

Every call to `Zeny.Secrets.get/1` or `Zeny.Secrets.get!/1` is logged via `Logger.info/2` with:
- The secret key name
- Timestamp (automatic via Logger)
- Caller context (if provided)

Secret **values** are never logged.

---

## Local Development Setup

```bash
# 1. Copy the example env file
cp .env.example .env

# 2. Generate required secrets
mix phx.gen.secret  # → SECRET_KEY_BASE
openssl rand -base64 32  # → ENCRYPTION_KEY
openssl rand -base64 64  # → JWT_SECRET

# 3. Start services
docker-compose up -d  # PostgreSQL, Redis, Meilisearch

# 4. Run the app
mix phx.server
```

See `.env.example` for all available configuration options.
