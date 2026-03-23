# Troubleshooting Guide

> **Status**: stub — to be expanded as the project matures.

## Known issues (Windows / WSL)

These are the most common issues encountered during development. Full detail is in `AGENTS.md` under **Windows / WSL Development — Critical Gotchas**.

| Symptom | Cause | Fix |
|---------|-------|-----|
| `mix` command fails with path error | `cwd` converted to Windows path in WSL | Use `bash run_in_api.sh mix <cmd>` |
| `Bcrypt.Base.gen_salt/2 undefined` | NIF compiled for wrong OS | `bash run_in_api.sh mix deps.compile bcrypt_elixir --force` |
| `assert_enqueued/1` always fails | Oban using `:inline` instead of `:manual` | Set `config :zeny, Oban, testing: :manual` in `config/test.exs` |
| Plug.Conn.InvalidHeaderError | CRLF in heredoc | Use `String.replace(~r/\r?\n/, " ")` |
| `:noproc` not caught | Redix exit not rescued | Add `catch :exit, reason ->` alongside `rescue` |
| Redis connection fails | Wrong pool name | Use `:redix_pool_0` through `:redix_pool_4` |
| Migrations fail after reset | Oban tables missing | Add `Oban.Migration.up(version: 12)` migration manually |

## Planned content

- Debugging GraphQL errors (GraphiQL, Absinthe error format)
- Reading Phoenix logs
- Inspecting Oban job queues
- Redis and Meilisearch connectivity issues
- Mobile app (Expo) build and runtime errors
