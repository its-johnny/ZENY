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
    events/                Event CRUD, visibility, publishing, search_events/1
    venues/                Venue management
    authorization/         RBAC, permission checks
    audit/                 Audit logging (log BEFORE execution)
    storage/               File upload, image processing
    search.ex              Meilisearch HTTP client (Phase 5)
    workers/               Oban background jobs
      search_index_worker.ex    Index events immediately on publish
      search_sync_worker.ex     Periodic full resync (6h schedule)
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

## What's Built (Phase 1–5)

### Phase 5: Search Integration ✅ (2026-03-27)

**Module**: `Zeny.Search` (276 lines)
- `build_document/1`: Event struct → searchable document (Unix timestamps)
- `build_filter/1`: Meilisearch filter strings (`visibility = "published"` always enforced)
- `search_events/1`: Full-text search + category/date range/company_id filters
- `index_event/1`, `remove_event/1`: Document lifecycle (add/update, remove)
- `bulk_index_events/1`: Batch indexing for full resync
- `configure_index/0`: Index settings (searchable, filterable, sortable attributes)
- `wait_for_indexing/0`: Poll task API until async indexing completes

**Workers**:
- `SearchIndexWorker`: Immediate indexing when events are published
- `SearchSyncWorker`: Periodic full resync every 6 hours (scheduled on app startup)

**GraphQL**:
- `searchEvents` query: Full-text query + filters (category, date range, company_id) with cursor pagination
- Automatic fallback to database query when Meilisearch unavailable
- Resolver uses Dataloader to prevent N+1

**Tests**: 17 integration tests (all passing, `async: false` for index safety)

**Critical gotcha**: Documents with multiple `*_id` fields need explicit `?primaryKey=id` query parameter. Without it, HTTP 202 (task accepted) masks actual task failures. See item 16 in "Meilisearch Gotchas" below.

**Task spec note**: Task 35.4 spec says "Create search/2 function" but the implementation is `search_events/1` (different name + aridity). This is intentional — `search_events/1` is clearer and aligns with the GraphQL query name. Functionality is complete per acceptance criteria.

---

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

## Meilisearch Gotchas (Phase 5+)

16. **Primary key inference**: When document has multiple `*_id` fields (e.g., `id` and `company_id`), Meilisearch cannot auto-infer the primary key. **Always add `?primaryKey=id` to document POST endpoints.** Without it, HTTP 202 (task accepted) hides the actual task failure — the async task fails silently and documents never get indexed.

17. **HTTP 202 ≠ success**: Meilisearch returns 202 (Accepted) immediately but the background task can fail later. When debugging search issues, **always check task status directly**: `curl http://localhost:7700/tasks/{task-id}`. Use `wait_for_indexing()` in tests before asserting search results.

18. **Integration test setup**: Meilisearch tests must use `use Zeny.DataCase, async: false` to avoid race conditions in async index operations. Also require `testing: :manual` Oban mode in config/test.exs so jobs are inserted into the queue (queryable with `assert_enqueued`).

## WSL Gotchas Specific to This App

- `bash run_in_api.sh` is mandatory — direct `cd apps/api && mix` fails due to path translation
- Redix pool names: `:redix_pool_0` through `:redix_pool_4` (never `:redix`)
- Heredocs: `String.replace(~r/\r?\n/, " ")` not `"\n"` to handle CRLF line endings
- bcrypt NIF: if NIF errors appear, run `bash run_in_api.sh mix deps.compile bcrypt_elixir --force`
- Oban migration: must create manually with `Oban.Migration.up(version: 12)`
- Gettext: `use Gettext.Backend, otp_app: :zeny`
- Refresh tokens: Do NOT use `timestamps()` in RefreshToken schema — only `created_at` field exists; pass truncated values explicitly
- Oban jobs: Use `testing: :manual` in config/test.exs so jobs are queryable with `assert_enqueued`
