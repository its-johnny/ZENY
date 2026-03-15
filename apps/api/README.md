# ZENY

ZENY es una ticketera SaaS en la nube para gestionar eventos y venta de entradas. Ofrece un ecosistema completo con marketing, distribucion, reventa segura Fan-to-Fan y control de aforos. Centrada en la experiencia movil pero tambien web, combate la reventa fraudulenta con tickets digitales vinculados al smartphone y QR Cambiante.

ZENY is a cloud SaaS ticketing platform for event management and ticket sales. Mobile-first, fights fraudulent resale with smartphone-linked digital tickets and rotating QR codes.

---

## Architecture

- **Backend**: Elixir/Phoenix, GraphQL (Absinthe), REST webhooks, Oban background jobs
- **Web**: Next.js 14+ (App Router), TailwindCSS + shadcn/ui
- **Mobile**: Expo + React Native, `apps/mobile-user` (ZENY) and `apps/mobile-manager` (ZENY Manager)
- **Database**: PostgreSQL (primary), Redis (cache/sessions/rate-limiting), Meilisearch (search)
- **Monorepo**: Nx with npm workspaces

---

## Prerequisites / Requisitos previos

| Program | Version | Notes |
|---|---|---|
| Docker Desktop | Latest | Runs PostgreSQL, Redis, Meilisearch, Mailhog |
| Elixir | 1.15+ | Includes Mix. https://elixir-lang.org/install.html |
| Erlang/OTP | 26+ | Required by Elixir. https://www.erlang.org/downloads |
| Node.js | 22+ | For web and mobile apps. https://nodejs.org |
| Git | Any | |

### Windows only: C compiler required

`bcrypt_elixir` is a C NIF. Without a C compiler, `mix deps.compile` will fail.

**Option A: Visual Studio Build Tools (recommended, free)**

1. Download from https://visualstudio.microsoft.com/visual-cpp-build-tools/
2. Select "Desktop development with C++"
3. Ensure MSVC, Windows SDK, and CMake are checked
4. `start.bat` auto-initializes the MSVC environment via vcvarsall.bat

Expected vcvarsall.bat path:
`C:\Program Files\Microsoft Visual Studio\2022\Community\VC\Auxiliary\Build\vcvarsall.bat`

**Option B: Docker only**

Run everything inside Docker containers, no C compiler needed on the host.

### Installing Elixir + Erlang

**Windows:**
```powershell
winget install Erlang.OTP
winget install Elixir.Elixir
```
Or via Chocolatey: `choco install erlang elixir`
Or manual installers: install Erlang first from erlang.org, then Elixir from elixir-lang.org

**Linux (Ubuntu/Debian):**
```bash
sudo apt-get install erlang elixir
```

**macOS:**
```bash
brew install elixir
```

**Any platform with asdf (recommended for version pinning):**
```bash
asdf plugin add erlang
asdf plugin add elixir
asdf install erlang 26.2
asdf install elixir 1.15.7-otp-26
asdf global erlang 26.2
asdf global elixir 1.15.7-otp-26
```

Verify: `elixir --version` (1.15+) and `erl -version` (OTP 26+)

---

## Quick Start / Inicio rapido

**Windows:**
```bat
start.bat
```
Initializes MSVC, starts Docker services, runs `mix deps.get` + `mix ecto.setup`, launches Phoenix.

**Linux / macOS:**
```bash
chmod +x start.sh
./start.sh
```

**Manual:**
```bash
docker compose -f infrastructure/docker/docker-compose.yml up -d
cd apps/api
mix deps.get
mix ecto.setup
mix phx.server
```

---

## Service URLs / URLs de los servicios

| Service | URL | Description |
|---|---|---|
| API | http://localhost:4000 | Phoenix REST + GraphQL |
| GraphiQL | http://localhost:4000/graphiql | Interactive GraphQL explorer |
| Health check | http://localhost:4000/health | Returns 200/503 with service status |
| Metrics | http://localhost:4000/metrics | Prometheus scrape endpoint |
| Mailhog UI | http://localhost:8025 | Catches all outgoing emails in dev |
| Meilisearch | http://localhost:7700 | Search engine dashboard |
| PostgreSQL | localhost:5432 | DB: zeny_dev, user: postgres |
| Redis | localhost:6379 | |

---

## Useful Commands / Comandos utiles

### API (run from apps/api)

```bash
# Dependencies
mix deps.get

# Database
mix ecto.setup          # create + migrate + seed
mix ecto.migrate        # run pending migrations
mix ecto.reset          # drop + recreate everything
mix ecto.rollback       # rollback last migration

# Server
mix phx.server          # starts on http://localhost:4000

# Tests
mix test.fast           # unit tests only, ~2 seconds
mix test                # full suite including property tests, ~2 minutes
mix test test/zeny/accounts/   # run a specific directory
mix test --failed       # re-run only failed tests

# Quality checks
mix compile --warnings-as-errors
mix credo --strict
mix dialyzer            # type checking, slow first run then cached
```

### Docker

```bash
# Start all services
docker compose -f infrastructure/docker/docker-compose.yml up -d

# Stop all services
docker compose -f infrastructure/docker/docker-compose.yml down

# View logs
docker compose -f infrastructure/docker/docker-compose.yml logs -f

# Wipe all data and restart
docker compose -f infrastructure/docker/docker-compose.yml down -v
docker compose -f infrastructure/docker/docker-compose.yml up -d
```

---

## Project Structure

```
apps/
  api/              Elixir/Phoenix backend
  web/              Next.js web platform (zeny.es)
  mobile-user/      Expo consumer app (ZENY)
  mobile-manager/   Expo manager + scanner app (ZENY Manager)
packages/
  ui/               Shared React components (shadcn/ui)
  types/            Shared TypeScript types
  api-client/       GraphQL client + generated types
  config/           Shared ESLint, Prettier, TS configs
  totp/             TOTP/scanner crypto helpers
infrastructure/
  docker/           Docker Compose for local dev
  k8s/              Kubernetes manifests
  nginx/            Reverse proxy config
```

---

## Documentation

| File | Purpose |
|---|---|
| AGENTS.md | Operating instructions for contributors and AI agents |
| STACK.md | Technology choices and rationale |
| CONTEXT.md | Current system state, known gotchas |
| ROADMAP.md | Phase status and milestone tracking |
| SCANNER_BEHAVIOUR.md | Scanner mode functional contract |

---

## Troubleshooting / Solucion de problemas

**bcrypt_elixir fails to compile on Windows**
Install Visual Studio Build Tools with "Desktop development with C++". `start.bat` handles the MSVC initialization automatically.

**mix ecto.setup fails, database already exists**
Run `mix ecto.reset` to drop and recreate.

**Docker services not starting**
Make sure Docker Desktop is running. Check logs:
`docker compose -f infrastructure/docker/docker-compose.yml logs`

**Tests are slow**
Use `mix test.fast` for unit tests only (~2s). Full `mix test` runs property-based tests (~2min due to many DB inserts with bcrypt).
