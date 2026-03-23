# CONTEXT.md

Working memory for agents. Captures what exists, what's missing, known bugs/gotchas, and what's next. Not a changelog — keep it factual and current. Update when something changes that any future agent needs to know.

---

## What Exists Right Now

### Monorepo
- Nx workspace at root (`nx.json`, `nx`, `nx.bat`)
- npm workspaces: `apps/*`, `packages/*`
- Directory skeleton for all apps and packages (mostly `.gitkeep` placeholders)

### Backend API (`apps/api`)
- Phoenix 1.7 app with Absinthe, Guardian, Oban, Ecto, Redix, Hammer
- PostgreSQL via Ecto — all migrations run (users, companies, events, venues, auth tables, audit_logs, oban_jobs)
- Redis pool via Redix (5 connections: `:redix_pool_0` to `:redix_pool_4`)
- `GET /health` — checks PostgreSQL, Redis, Meilisearch; returns 200/503 with per-service detail
- `GET /metrics` — Prometheus scrape endpoint (also port 9568)
- `Zeny.TelemetryHandler` — Phoenix request logging, slow Ecto query warnings (>1000ms), Oban job events
- Security headers middleware (CSP, HSTS, X-Frame-Options, etc.)
- Webhook controller stubs (Stripe, Redsys, PayPal)
- `Zeny.Accounts.User` — schema + `registration_changeset/2` with full validation (email, username 3–50, password strength, bcrypt cost 12)
- `Zeny.Accounts.register_user/1` — context function, inserts via changeset
- `Zeny.Auth.Guardian` — Guardian module with RS256, `subject_for_token`, `resource_from_claims`, `build_claims` (adds email + role to claims)
- `Zeny.Auth.KeyFetcher` — Agent-based RSA key pair generator; uses `JWT_PRIVATE_KEY`/`JWT_PUBLIC_KEY` env vars in prod, auto-generates in dev/test
- `Zeny.Auth.Tokens` — `generate_access_token/1`, `generate_token_pair/2`, `verify_access_token/1`, `verify_refresh_token/1`, `revoke_refresh_token/1`, `revoke_all_refresh_tokens/1`
- `Zeny.Accounts.refresh_tokens/2` — full refresh flow: verifies token, revokes old, issues new pair, touches session `last_active_at`
- `Zeny.Accounts.touch_latest_session/1` — updates `last_active_at` on the most recent session for a user
- `Zeny.Auth.RefreshToken` — Ecto schema for `refresh_tokens` table (no `timestamps()` — table only has `created_at`, not `inserted_at`/`updated_at`)
- `Zeny.Accounts.Session` — Ecto schema for `sessions` table (same pattern: `created_at` only, no `timestamps()`)
- `Zeny.Accounts.authenticate_user/2` — verifies email+password, runs `Bcrypt.no_user_verify()` for timing safety on missing users, returns `{:ok, user}`, `{:error, :invalid_credentials}`, or `{:error, :account_locked}`
- `Zeny.Accounts.account_locked?/1` — checks `locked_until` field against current time
- `Zeny.Accounts.create_session/2`, `list_sessions/1`, `delete_session/2` — session lifecycle management
- `Zeny.Accounts.User.lockout_changeset/2` — changeset for updating `failed_login_attempts` and `locked_until`
- Account lockout: 5 failed attempts → 15-minute lock; counter resets on successful login
- `Zeny.Auth.PhoneVerification` — `request_verification/1` (generates 6-digit OTP, stores SHA-256 hash, enqueues SMS job, rate-limits 3/5min per phone) and `confirm_verification/2` (verifies OTP, marks phone_verified=true, tracks attempts)
- `Zeny.Auth.PhoneVerificationCode` — Ecto schema for `phone_verification_codes` table
- `Zeny.Workers.SendPhoneVerificationSms` — Oban worker (queue: `:sms`) that sends OTP via Twilio REST API using Finch; falls back to Logger in dev/test when credentials absent
- `Zeny.Accounts.User.phone_verified_changeset/2` — changeset for updating `phone` and `phone_verified` fields
- `Zeny.Accounts.request_phone_verification/1`, `confirm_phone_verification/2` — delegates to `PhoneVerification`
- Oban `:sms` queue added to config (concurrency 10)
- `Zeny.Audit.Log` — Ecto schema for the immutable `audit_logs` table (user_id, action, resource_type, resource_id, metadata, created_at)
- `Zeny.Audit` — context module with `log/5` (append-only, sanitizes sensitive metadata keys), `query_logs/1` (filters: user_id, resource_type, action, date range; pagination: limit/offset; ordered desc by created_at), `count_logs/1`
- Audit logging wired into: `register_user`, `authenticate_user` (login), `revoke_session` (logout), `confirm_reset` (password reset), `verify_and_enable` (2FA enable), `disable` (2FA disable), `create_company`, `update_company`, `remove_manager`, `create_role_and_accept` (invitation acceptance), `log_account_deletion`
- GraphQL audit types, resolver, and queries added to schema (restricted to SUPERADMIN/SUPPORT)
- `Zeny.Auth.RefreshToken` — fixed `created_at` field: removed `autogenerate` (was producing microseconds rejected by `:utc_datetime`); callers must pass truncated value explicitly
- `anonymize_and_cleanup` — fixed anonymized username to use first 8 chars of UUID (`"deleted_<8chars>"`) to stay within the 30-char DB `username_length` check constraint
- `start.bat` at repo root — starts Docker services, runs `mix deps.get` + `mix ecto.setup`, launches server

### Tests
- `test/zeny/accounts/user_test.exs` — 7 unit tests for registration changeset
- `test/zeny/accounts/registration_property_test.exs` — 3 property tests (valid attrs, duplicate email, duplicate username)
- `test/zeny/accounts/authentication_test.exs` — 17 unit tests for authenticate_user, account lockout, and session management
- `test/zeny/accounts/authentication_property_test.exs` — 3 property tests (valid credentials, wrong password, non-existent email)
- `test/zeny/auth/refresh_token_test.exs` — 7 unit tests for refresh token flow (valid refresh, token rotation, expiry, invalid tokens, session touch)
- `test/zeny/auth/refresh_token_property_test.exs` — 1 property test (Property 11: token refresh round-trip)
- `test/zeny/auth/phone_verification_test.exs` — 14 unit tests for phone verification (request, hash storage, expiry, rate limiting, OTP validation, attempt tracking, reuse prevention)
- `test/zeny/auth/phone_verification_property_test.exs` — 1 property test (Property 26: phone_verified state transition)
- `test/zeny/audit/audit_test.exs` — 21 unit tests for audit logging (log creation, query filters, count, immutability, integration with accounts/companies)
- `test/zeny/audit/audit_property_test.exs` — 4 property tests (Properties 36, 37: required fields, immutability)
- All 363 tests pass (46 properties + 317 unit tests), 0 failures

### CI/CD (`.github/workflows/`)
- `api.yml` — compile (warnings-as-errors), Credo strict, Dialyzer (PLT cached), `mix test --cover`
- `web.yml`, `mobile-user.yml`, `mobile-manager.yml` — lint/typecheck with `hashFiles` guards

### Infrastructure
- `infrastructure/docker/docker-compose.yml` — PostgreSQL, Redis, Meilisearch, Mailhog with health checks
- `infrastructure/k8s/` and `infrastructure/nginx/` — skeleton manifests

---

## What Does NOT Exist Yet

- `apps/web/package.json` — web app not scaffolded
- `apps/mobile-user/package.json`, `apps/mobile-manager/package.json` — same
- GraphQL schema — no types, queries, or mutations
- Login logic, RBAC middleware
- Any business logic beyond health/metrics and user registration

---

## Known Gotchas

1. Never use `&&` in shell commands — use `cwd` param in tool calls or PowerShell `Push-Location`/`Pop-Location`
2. Heredocs in CRLF files embed `\r\n` — strip with `~r/\r?\n/` not `"\n"` when building header values
3. Redis pool names are `:redix_pool_0` through `:redix_pool_4` — never `:redix`
4. `:noproc` is an exit, not an exception — always add `catch :exit` alongside `rescue` for Redis calls
5. `Redix.start_link/2` only accepts `(uri, opts)` — for keyword config use `start_link/1` with merged opts
6. `unique_index` and `index` on the same column generate the same name — remove the redundant non-unique one
7. Oban tables need their own migration: `Oban.Migration.up(version: 12)` — not created by `mix ecto.setup`
8. Use `use Gettext.Backend, otp_app: :zeny` — `use Gettext` is deprecated
9. `bcrypt_elixir` requires C build tools on Windows — install Visual Studio Build Tools with "Desktop development with C++"; `start.bat` calls vcvarsall.bat automatically
10. `stream_data` must be `~> 1.0` — version 0.6 uses deprecated `ExUnit.Case.register_test/4`
11. `mix test` is slow (~2min) because property tests do many DB inserts with bcrypt — use `mix test.fast` for unit tests only (~2s)
12. vcvarsall.bat expected at `C:\Program Files\Microsoft Visual Studio\2022\Community\VC\Auxiliary\Build\vcvarsall.bat` — if missing, `start.bat` warns but continues
13. `refresh_tokens` migration uses `created_at` only (no `inserted_at`/`updated_at`) — do NOT use `timestamps()` in `RefreshToken` schema; use `field :created_at, :utc_datetime` and pass a truncated value explicitly in the changeset
14. Oban `testing: :inline` makes jobs execute immediately but NOT queryable via `assert_enqueued` — use `testing: :manual` in test.exs so jobs are inserted into the DB queue and `assert_enqueued` works correctly
15. `update_company` and similar context functions must check resource existence BEFORE authorization — otherwise unknown IDs return `:unauthorized` instead of `:not_found`

### Agent Terminal Environment (CRITICAL)

The Kiro agent terminal runs inside **WSL (Ubuntu)**, not Windows cmd or PowerShell. This has several important consequences:

- **Elixir version**: WSL uses the version managed by **asdf** (`~/.asdf/installs/elixir/...`). The system Elixir in WSL is 1.15+. PowerShell on Windows has a separate Elixir install (may be older — 1.14 — and will fail with `mix.exs` version constraints). Always run `mix` commands in WSL, never in PowerShell.
- **`cwd` parameter is broken for WSL paths**: The Kiro tool converts `cwd` to a Windows path (`c:\...`) which WSL cannot resolve. Workaround: write a small shell script at the repo root and call it with `bash script.sh`, or use `bash -c 'cd /mnt/c/... && mix ...'` inline.
- **bcrypt_elixir NIF in WSL**: `build-essential` is already installed in WSL. If the NIF is not compiled (e.g. after a fresh clone or switching environments), run: `mix deps.compile bcrypt_elixir --force` from `apps/api` in WSL. For the test env: `env MIX_ENV=test mix deps.compile bcrypt_elixir --force`.
- **PowerShell is available** in the Kiro terminal alongside WSL bash. Use it when you need Windows-native commands (e.g. `git`, `docker`). For `mix` commands always stay in WSL.
- **Path with `!` in bash**: The repo path contains `!TFG` which triggers bash history expansion. Use `--norc --noprofile` or single-quote the path, or write a helper script at the repo root to avoid the issue entirely.

---

## Known Issues & Technical Debt

Discovered via `/understand` codebase analysis (2026-03-23). These are not blockers for current work but must be addressed before production.

### Critical / Core Differentiator
- **`packages/totp/` is entirely stubs** — the offline scanner crypto engine is not implemented. The hash cache, TOTP generation, and offline validation are all empty functions. This is ZENY's core differentiator and must be built before any real event scanning.

### GraphQL Schema Violations (violate `graphql-schema-rules.md`)
- **`audit_queries.ex`** uses offset pagination (`limit`/`offset`) — must be converted to cursor-based (Absinthe Relay `connection_field`). Flagged in steering as non-negotiable.
- **`event_queries.ex`** same issue — offset pagination on event listing queries.
- **`auth_queries.ex`** has an inline `Repo.preload` call — bypasses the context layer. Must be moved to the `Accounts` context.

### Performance
- **`accept_invitation/2`** does a linear scan over all tokens comparing bcrypt hashes — O(n) cost at scale. If a company has many pending invitations this will be slow. Fix: store a hashed lookup key alongside the bcrypt hash, or use a separate indexed token column.

### Design Notes (not bugs, but worth knowing)
- **Events always start as `visibility: "draft"`** regardless of caller input — this is intentional security design, not a bug. Don't "fix" it.
- **`audit_logs` uses `nilify_all` on user delete** — intentional GDPR-compliant immutability. Audit records are preserved but user reference is nullified. Do not change to `delete_all`.

---

## Phase Status

| Phase | Status |
|---|---|
| Phase 1: Core Infrastructure | completed — tasks 1–9 done |
| Phase 2: Authentication & Authorization | completed — tasks 10–21 done |
| Phase 3: User & Company Management | completed — tasks 22–29 done (23.5, 23.6 deferred, checkpoint passed) |
| Phase 4: Event & Venue Management | in progress — task 30 (venues) done, tasks 31–34 pending |
| Phase 5+ | planned |

---

## Next Up

Phase 4: Event management (task 31), Event listing/filtering (task 32), GraphQL schema for events/venues (task 33), Phase 4 checkpoint (task 34)
