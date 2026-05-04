# Setup Guide

**Status**: Phase 5 Complete (Search Integration) — Phase 6 In Progress

## Prerequisites

### All Platforms

- **Git** — for cloning and version control
- **Docker & Docker Compose** — for PostgreSQL, Redis, Meilisearch, Mailhog
- **Node.js 18+** — for web, mobile, and shared packages (`pnpm` workspaces)

### macOS / Linux

- **asdf** — version manager for Elixir, OTP, Node.js
  ```bash
  git clone https://github.com/asdf-vm/asdf.git ~/.asdf
  source ~/.asdf/asdf.sh
  ```
- **Elixir 1.15+** and **OTP 26+** via asdf
  ```bash
  asdf plugin add elixir https://github.com/asdf-vm/asdf-elixir.git
  asdf plugin add erlang https://github.com/asdf-vm/asdf-erlang.git
  cd <repo> && asdf install
  ```

### Windows

- **WSL2** with Ubuntu 22.04 LTS
- **Visual Studio Build Tools** with "Desktop development with C++" workload (required for bcrypt_elixir)
  - Install: https://visualstudio.microsoft.com/visual-cpp-build-tools/
  - Run `vcvarsall.bat` from: `C:\Program Files\Microsoft Visual Studio\2022\Community\VC\Auxiliary\Build\`
- **Elixir & OTP in WSL** (installed via asdf in WSL, not Windows)
- **Docker Desktop** with WSL2 integration enabled

## Clone & Install

```bash
# Clone repo
git clone https://github.com/its-johnny/ZENY.git
cd ZENY

# Install dependencies (pnpm workspaces + Elixir)
pnpm install
cd apps/api
mix deps.get
```

## Environment Setup

### macOS / Linux

```bash
# Start Docker services
docker compose -f infrastructure/docker/docker-compose.yml up -d

# Set up Elixir database
cd apps/api
mix ecto.setup

# Start API server (port 4000)
mix phx.server

# In another terminal, start web app (port 3000)
cd apps/web
npm run dev
```

### Windows (Recommended: Use `start.bat`)

```bash
# One-command startup — starts Docker + API + Web
./start.bat

# Or manually:
docker compose -f infrastructure/docker/docker-compose.yml up -d
wsl bash -c "cd /mnt/c/Users/<user>/Documents/ZENY/apps/api && bash ../../run_in_api.sh mix ecto.setup"
wsl bash -c "cd /mnt/c/Users/<user>/Documents/ZENY/apps/api && bash ../../run_in_api.sh mix phx.server"
cd apps/web && pnpm run dev
```

## Verify Installation

| Service | URL | Expected |
|---------|-----|----------|
| **API Health** | http://localhost:4000/health | 200 OK, JSON with DB/Redis/Meilisearch status |
| **GraphiQL** | http://localhost:4000/graphiql | GraphQL playground loads |
| **Web** | http://localhost:3000 | Next.js page loads |
| **Mailhog** | http://localhost:8025 | Email UI (dev emails) |
| **Meilisearch** | http://localhost:7700/health | 200 OK, JSON health status |

## Key Commands

### API (Elixir) — Run all via `bash run_in_api.sh`

```bash
bash run_in_api.sh mix phx.server       # Dev server (http://localhost:4000)
bash run_in_api.sh mix test             # Full test suite (~2 min, includes property tests)
bash run_in_api.sh mix test.fast        # Unit tests only (~2 s)
bash run_in_api.sh mix credo --strict   # Linting
bash run_in_api.sh mix compile --warnings-as-errors
bash run_in_api.sh mix ecto.setup       # Create DB + migrations
bash run_in_api.sh mix ecto.reset       # Drop + recreate DB
```

### Web (Next.js)

```bash
cd apps/web
pnpm run dev              # Dev server (http://localhost:3000)
pnpm run build
pnpm run test
pnpm run lint
```

### Mobile (Expo)

```bash
cd apps/mobile-user
pnpm run start            # Expo CLI — choose iOS/Android
pnpm run test
pnpm run lint
```

### Entire Workspace (Nx)

```bash
pnpm run lint             # All projects
pnpm run test             # All projects
pnpm run typecheck        # All projects
pnpm run format:check     # Formatting
pnpm run format:write     # Fix formatting
```

## Troubleshooting

### bcrypt NIF errors (Windows/WSL)

```bash
# Rebuild bcrypt_elixir with C tools available
bash run_in_api.sh mix deps.compile bcrypt_elixir --force
env MIX_ENV=test bash run_in_api.sh mix deps.compile bcrypt_elixir --force
```

### "Path with ! in bash" (repo contains `!TFG`)

Bash history expansion interferes with paths containing `!`. Solutions:

```bash
# Option 1: Use single quotes
cd '/mnt/c/Users/sellm/Documents/ZENY'

# Option 2: Escape with backslash
cd /mnt/c/Users/sellm/Documents/\!TFG

# Option 3: Use helper script (recommended)
# Write a script at repo root, call it with: bash script.sh <cmd>
```

### Redis connection errors

Ensure pool names are correct: `:redix_pool_0` through `:redix_pool_4` (never `:redix`).
Check `config/dev.exs` for Redix configuration.

### Meilisearch indexing not working

- Verify Meilisearch is running: `curl http://localhost:7700/health`
- Check that `?primaryKey=id` is added to document POST endpoints
- Use `wait_for_indexing()` in tests to wait for async indexing to complete
- Query task status directly: `curl http://localhost:7700/tasks/{task-id}`

## Next Steps

- Read [guides/architecture.md](./architecture.md) to understand system design
- Read [CLAUDE.md](../../CLAUDE.md) at repo root for agent context
- See [.kiro/specs/](../../.kiro/specs/) for detailed requirements and design
