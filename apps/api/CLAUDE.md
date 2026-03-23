# apps/api — Elixir/Phoenix Backend

GraphQL (Absinthe) + REST webhooks. Business logic, auth, multi-tenancy, scanner token system.

## Purpose within ZENY

The single source of truth for all data. Exposes:
- GraphQL API for web and mobile clients
- REST endpoints for scanner tokens and payment webhooks
- Phoenix Channels for real-time scanner updates

## Module Structure

```
lib/
  zeny/                    Business logic (pure Elixir, no web concerns)
    accounts/              User auth, registration, sessions
    auth/                  JWT tokens, OAuth, 2FA, KeyFetcher RSA agent
    companies/             Company management, manager invitations
    events/                Event CRUD, visibility, publishing
    venues/                Venue management
    authorization/         RBAC, permission checks
    audit/                 Audit logging (log BEFORE execution)
    storage/               File upload, image processing
    workers/               Oban background jobs
  zeny_web/                Web layer (Phoenix, no business logic)
    schema/types/          Absinthe GraphQL type definitions
    resolvers/             GraphQL resolvers (call zeny/* contexts only)
    middleware/            Auth middleware, error formatting
    controllers/           REST controllers (scanner, webhooks, health)
    channels/              Phoenix Channels (scanner real-time)
```

## Commands (always run via WSL helper)

```bash
bash run_in_api.sh mix test                # full suite with property tests (~2 min)
bash run_in_api.sh mix test.fast           # unit tests only (~2 s)
bash run_in_api.sh mix test apps/api/test/path/to/test_file.exs   # single file
bash run_in_api.sh mix test --only property                        # property tests only
bash run_in_api.sh mix credo --strict
bash run_in_api.sh mix compile --warnings-as-errors
bash run_in_api.sh mix ecto.migrate
bash run_in_api.sh mix ecto.rollback
```

## Key Dependencies

| Dep | Purpose |
|-----|---------|
| Absinthe | GraphQL schema and execution |
| Guardian | JWT RS256 token generation/validation |
| Ecto + Postgrex | Database ORM + PostgreSQL driver |
| Oban | Background job queue (PostgreSQL-backed) |
| Redix | Redis client (pool: `:redix_pool_0` to `:redix_pool_4`) |
| bcrypt_elixir | Password hashing (cost ≥ 12) |
| ExMachina | Test factories |
| StreamData | Property-based testing |

## Conventions (non-negotiable)

Read `.kiro/steering/elixir-conventions.md` before writing any Elixir code. Key points:

- Every public module: `@moduledoc`; every public function: `@doc` + `@spec`
- DB operations: Ecto changesets only — no raw SQL
- Atomicity: `Ecto.Multi` for multi-step DB operations
- Error shape: `{:ok, result}` / `{:error, reason}` everywhere; use `with` chains
- Resolvers never call `Repo` directly — always go through a context module
- N+1: use Dataloader for associations in GraphQL resolvers
- Oban workers: one module per job type, idempotent, `unique: [period: 60]`
- Audit logging: always log BEFORE the operation executes (not after)

## Testing Patterns

Read `.kiro/steering/test-patterns.md` for full detail.

- Mirror `lib/` structure under `test/`
- Use ExMachina factories from `test/support/factory.ex`
- Property tests with StreamData for auth, scanner, and payment critical paths
- Coverage targets: 80%+ overall, 90%+ for auth and scanner modules
- `config/test.exs` must have `config :zeny, Oban, testing: :manual`

## Security Rules

Read `.kiro/steering/security-rules.md`. Non-negotiable:

- bcrypt cost ≥ 12
- RS256 JWT — never HS256
- Rate limit: auth endpoints 5 req/15min per IP
- Audit log these events BEFORE execution: login, logout, role change, password change, company/event ops, deletion

## Context Management

This app has significant depth — Elixir contexts, schema types, resolvers, workers. Always delegate exploration.

### Delegation Rules

- Trigger: task requires reading 3+ files → spawn subagent
- Trigger: tracing a bug across contexts, resolvers, or workers → subagent
- Trigger: understanding an unfamiliar module or Ecto schema → subagent

### Subagent Contract

- Return concise structured summary only: **Finding** + **Relevant files** + **Recommendation**
- Never return raw file contents to the main session
- No findings → return single line: "No relevant findings."

### Decision Guide

```
Task type                             → Where to run
──────────────────────────────────────────────────────
Editing 1–2 already-known files       → Main session
Understanding a context module        → Subagent
Tracing a GraphQL resolver chain      → Subagent
Reading migrations or schema files    → Subagent
Writing changesets, resolvers, tests  → Main session (post-summary)
```

## WSL Gotchas Specific to This App

- `bash run_in_api.sh` is mandatory — direct `cd apps/api && mix` fails due to path translation
- Redix pool names: `:redix_pool_0` through `:redix_pool_4`
- Heredocs: `String.replace(~r/\r?\n/, " ")` not `"\n"`
- bcrypt NIF: if NIF errors appear, run `bash run_in_api.sh mix deps.compile bcrypt_elixir --force`
- Oban migration: must create manually with `Oban.Migration.up(version: 12)`
- Gettext: `use Gettext.Backend, otp_app: :zeny`
