---
inclusion: auto
---

# Elixir/Phoenix Conventions for ZENY

## Module Structure

- Business logic lives in `apps/api/lib/zeny/` — one context module per domain
- Web layer lives in `apps/api/lib/zeny_web/` — controllers, resolvers, middleware
- Every public module must have `@moduledoc`
- Every public function must have `@doc` and `@spec`

## Context Pattern

Each domain (accounts, companies, events, etc.) follows this structure:

```
lib/zeny/<domain>/
  <entity>.ex        # Ecto schema
  <domain>.ex        # Context module (public API)
  workers/           # Oban workers for this domain
```

Context modules are the only entry point — never call Repo directly from resolvers or controllers.

## Ecto Rules

- All DB writes go through changesets — no raw inserts
- Use `Ecto.Multi` for operations that must be atomic
- Always add `@spec` to changeset functions
- Migrations are timestamped and irreversible (no destructive down/0 in production)

## Error Handling

- Return `{:ok, result}` or `{:error, reason}` from all context functions
- Use `with` for chaining multiple operations
- Never raise in business logic — only at boundaries (controllers/resolvers)

## GraphQL (Absinthe)

- Types defined in `lib/zeny_web/schema/types/`
- Resolvers in `lib/zeny_web/resolvers/`
- Middleware in `lib/zeny_web/middleware/`
- All mutations require authentication middleware except `register` and `login`
- Use dataloader for associations to avoid N+1 queries

## Background Jobs (Oban)

- One worker module per job type in `lib/zeny/workers/`
- Workers must be idempotent
- Use `unique: [period: 60]` for jobs that should not duplicate
- Always handle `{:error, reason}` and let Oban retry with backoff

## Testing

- Unit tests mirror the lib/ structure under test/
- Use `StreamData` for property-based tests on critical paths
- Use `ExMachina` factories for test data
- DataCase for DB tests, ConnCase for HTTP tests

## Windows Development Gotchas

This project runs on Windows. Keep these in mind:

### Line endings in heredocs
Elixir heredocs in files with CRLF endings embed `\r` characters.
When building HTTP header values from heredocs, always strip both:
```elixir
|> String.replace(~r/\r?\n/, " ")
```
Never use `String.replace("\n", " ")` alone — leaves `\r` causing `Plug.Conn.InvalidHeaderError`.

### Shell commands in hooks
Never use `cd dir && command` — unreliable on Windows. Use PowerShell:
```
powershell -Command "Push-Location apps\api; mix credo --strict; Pop-Location"
```

### Redix pool naming
The Redis pool uses `:redix_pool_0` through `:redix_pool_4`. Never reference `:redix` directly.
`:noproc` is an exit not an exception — use `catch :exit, reason` not just `rescue`.

### Redix.start_link/2 signature
`start_link/2` only accepts `(binary_uri, keyword)`. For keyword config, merge name into opts and call `start_link/1`:
```elixir
opts = redis_opts(config) ++ [name: pool_name(i)]
{Redix, :start_link, [opts]}
```

### Migrations
- `unique_index` and `index` on the same column generate the same name — remove the redundant one.
- Oban requires its own migration: `Oban.Migration.up(version: 12)`.
- Dirty migration state (tables exist, schema_migrations empty): run `mix ecto.reset`.

### Gettext
Use `use Gettext.Backend, otp_app: :zeny` — the old form is deprecated.
