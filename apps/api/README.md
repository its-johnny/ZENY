# ZENY API

> **ES** | Backend de ZENY. API GraphQL + REST construida con Elixir/Phoenix, Absinthe, Guardian, Oban y PostgreSQL.
>
> **EN** | ZENY backend. GraphQL + REST API built with Elixir/Phoenix, Absinthe, Guardian, Oban and PostgreSQL.

For monorepo setup and Docker instructions see the [root README](../../README.md).
Para la configuración del monorepo y Docker ver el [README raíz](../../README.md).

---

## Stack

| Concern | Library |
|---|---|
| Web framework | Phoenix 1.7 |
| GraphQL | Absinthe + Absinthe.Phoenix |
| Authentication | Guardian (RS256 JWT) |
| Password hashing | bcrypt_elixir (cost 12) |
| Background jobs | Oban |
| Database | Ecto + PostgreSQL (Postgrex) |
| Cache / sessions | Redix (pool of 5) |
| Rate limiting | Hammer |
| Search | Meilisearch (via HTTP) |
| Metrics | PromEx / prometheus_ex |
| HTTP client | Finch |
| 2FA | nimble_totp + qr_code |
| OAuth | Ueberauth (Google + Apple) |
| Property tests | StreamData |

---

## Setup

```bash
# From apps/api
mix deps.get
mix ecto.setup      # create + migrate + seed
mix phx.server      # http://localhost:4000
```

Requires PostgreSQL, Redis, and Meilisearch running. Use Docker Compose from the repo root:

```bash
docker compose -f infrastructure/docker/docker-compose.yml up -d
```

---

## Environment Variables / Variables de entorno

Copy `.env.example` at the repo root and fill in the values. Key variables:

| Variable | Description |
|---|---|
| `DATABASE_URL` | PostgreSQL connection string |
| `REDIS_URL` | Redis connection string |
| `MEILISEARCH_URL` | Meilisearch base URL |
| `MEILISEARCH_KEY` | Meilisearch master key |
| `JWT_PRIVATE_KEY` | RSA private key (PEM) for JWT signing |
| `JWT_PUBLIC_KEY` | RSA public key (PEM) for JWT verification |
| `SECRET_KEY_BASE` | Phoenix secret key base (64+ chars) |
| `TWILIO_ACCOUNT_SID` | Twilio account SID (phone verification) |
| `TWILIO_AUTH_TOKEN` | Twilio auth token |
| `TWILIO_FROM_NUMBER` | Twilio sender phone number |
| `GOOGLE_CLIENT_ID` | Google OAuth client ID |
| `GOOGLE_CLIENT_SECRET` | Google OAuth client secret |
| `APPLE_CLIENT_ID` | Apple Sign-In client ID |
| `APPLE_CLIENT_SECRET` | Apple Sign-In client secret |

In `dev` and `test`, JWT keys are auto-generated in memory — no env vars needed.

---

## Useful Commands / Comandos útiles

```bash
# Dependencies / Dependencias
mix deps.get

# Database / Base de datos
mix ecto.setup          # create + migrate + seed
mix ecto.migrate        # run pending migrations
mix ecto.reset          # drop + recreate everything
mix ecto.rollback       # rollback last migration

# Server / Servidor
mix phx.server          # starts on http://localhost:4000

# Tests
mix test.fast           # unit tests only (~2s, excludes :property tag)
mix test                # full suite including property tests (~2min)
mix test test/zeny/accounts/        # run a specific directory
mix test --only property            # property tests only
mix test --failed                   # re-run only failed tests

# Quality gates / Calidad
mix compile --warnings-as-errors
mix credo --strict
mix dialyzer            # type checking (slow first run, then cached)
```

---

## Project Structure / Estructura del proyecto

```
apps/api/
  config/
    config.exs          Runtime-independent config
    dev.exs             Dev overrides
    test.exs            Test overrides
    runtime.exs         Runtime config (reads env vars)
  lib/
    zeny/
      accounts/         User schema, session schema, UserCompanyRole
      accounts.ex       Accounts context (register, authenticate, sessions)
      auth/             Guardian, tokens, OAuth, 2FA, password reset, phone verification
      authorization.ex  RBAC: has_role?/2, has_permission?/3
      rate_limiter.ex   Hammer wrapper
      workers/          Oban workers (email, SMS)
    zeny_web/
      controllers/      REST controllers (OAuth callback, webhooks, health, metrics)
      middleware/        Absinthe middleware (RequireRole, RequirePermission)
      router.ex         Phoenix router
      endpoint.ex       Phoenix endpoint (CORS, security headers)
  priv/
    repo/migrations/    All Ecto migrations
  test/
    support/
      fixtures/         Test fixtures (user_fixture, company_id_fixture)
    zeny/
      accounts/         Registration and authentication tests
      auth/             Token, 2FA, OAuth, phone verification tests
      authorization/    RBAC unit and property tests
```

---

## API Endpoints

### REST

| Method | Path | Description |
|---|---|---|
| GET | `/health` | Service health check (DB, Redis, Meilisearch) |
| GET | `/metrics` | Prometheus scrape endpoint |
| GET | `/auth/google` | Initiate Google OAuth flow |
| GET | `/auth/google/callback` | Google OAuth callback |
| GET | `/auth/apple` | Initiate Apple Sign-In flow |
| GET | `/auth/apple/callback` | Apple Sign-In callback |

### GraphQL

All GraphQL operations go through `POST /api/graphql`.
Interactive explorer available at `GET /graphiql` in dev.

GraphQL schema is being built incrementally — see `ROADMAP.md` for current phase status.

---

## Authentication Flow / Flujo de autenticación

```
Register → access_token (15min) + refresh_token (7d)
Login    → access_token + refresh_token (+ 2FA TOTP if enabled)
Refresh  → new access_token + new refresh_token (old one invalidated)
Logout   → refresh_token revoked
```

- Access tokens: RS256 JWT, 15-minute TTL
- Refresh tokens: stored as bcrypt hash in `refresh_tokens` table
- 2FA: TOTP via `nimble_totp`, backup codes supported
- Account lockout: 5 failed attempts → 15-minute lock

---

## RBAC

Global role hierarchy: `SUPERADMIN > SUPPORT > USER`

Company-scoped roles: `COMPANY_ADMIN > MANAGER`

- `Zeny.Authorization.has_role?/2` — checks global role
- `Zeny.Authorization.has_permission?/3` — checks company-scoped role (SUPPORT+ bypasses)
- `ZenyWeb.Middleware.RequireRole` — Absinthe middleware for global role gates
- `ZenyWeb.Middleware.RequirePermission` — Absinthe middleware for company-scoped gates

---

## Testing

```bash
mix test.fast   # 147 unit tests, ~2s
mix test        # 147 unit tests + 17 property tests, ~2min
```

Property tests use `StreamData` and cover: registration uniqueness, token expiry, credential validation, account lockout, 2FA enforcement, token refresh round-trip, password reset session invalidation, phone verification state, and authorization hierarchy.

---

## Migrations

```bash
# Create a new migration
mix ecto.gen.migration create_my_table

# Run all pending
mix ecto.migrate

# Rollback one step
mix ecto.rollback
```

All migrations live in `priv/repo/migrations/`. Oban tables are managed via `Oban.Migration` — see `priv/repo/migrations/*_create_oban_jobs.exs`.
