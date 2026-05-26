# ZENY

> **ES** | ZENY es una plataforma SaaS de ticketing en la nube para gestión de eventos y venta de entradas. Mobile-first, combate la reventa fraudulenta con tickets digitales vinculados al smartphone y QR rotativo.
>
> **EN** | ZENY is a cloud SaaS ticketing platform for event management and ticket sales. Mobile-first, fights fraudulent resale with smartphone-linked digital tickets and rotating QR codes.

---

## Demo TFG (defensa)

```powershell
.\scripts\start_demo.ps1
```

| Rol | Email | Contraseña |
|-----|-------|------------|
| Usuario | `user@zeny.es` | `User123!` |
| Manager / escáner | `manager@zeny.es` | `Manager123!` |
| Superadmin | `admin@zeny.es` | `Admin123!` |

Token escáner: `FEST01`. Guías: [`docs/DEMO_CUENTAS_Y_COMANDOS.md`](docs/DEMO_CUENTAS_Y_COMANDOS.md) (deploy solo, Wi‑Fi/USB, troubleshooting), [`docs/DEMO_START.md`](docs/DEMO_START.md). Memoria y guiones: [`.tfg/`](.tfg/).

**Estado:** plataforma funcional para demo — compra (`confirmDemoOrder` con `DEMO_MODE=true`), tickets con QR TOTP rotativo, escáner online/offline, web unificada + backoffice en `:3000`, app [`apps/mobile-demo`](apps/mobile-demo).

---

## Architecture / Arquitectura

| Monorepo | Nx with pnpm workspaces |

### Nx Monorepo & Nx Cloud

This repo is managed with **[Nx](https://nx.dev)** — a smart monorepo build system that understands the dependency graph between apps and packages. It only rebuilds and retests what has actually changed.

All JS/TS tasks (`build`, `test`, `lint`, `typecheck`) go through Nx:

```powershell
pnpm exec nx run <project>:<target>       # single project
pnpm exec nx run-many --target=test       # all projects
pnpm exec nx affected --target=test       # only projects affected by your changes
```

The workspace is connected to **[Nx Cloud](https://nx.app)** for distributed caching. When a task has already run on any machine or branch with the same inputs, Nx restores the result from the remote cache instead of re-running it — making CI and local dev significantly faster.

To use Nx Cloud, set the access token in your environment before running any Nx target. The token lives in `.env`:

```powershell
# Load .env for the current session (PowerShell)
Get-Content .env | ForEach-Object {
  if ($_ -match '^\s*([^#][^=]+)=(.*)$') {
    [System.Environment]::SetEnvironmentVariable($Matches[1].Trim(), $Matches[2].Trim(), 'Process')
  }
}
```

Without the token, Nx falls back to local cache only — everything still works, just without the shared speedup.

---

## Visual Overview / Resumen Visual

### System Architecture / Arquitectura del Sistema

```mermaid
graph TD
    subgraph "Monorepo (Nx)"
        subgraph "Apps"
            API["Backend API (Elixir/Phoenix)"]
            Web["Web Platform (Next.js)"]
            MobileDemo["Mobile Demo (Expo/RN)"]
            UserApp["User App (Expo/RN)"]
            ManagerApp["Manager App (Expo/RN)"]
        end
        subgraph "Shared Packages"
            UI["UI Components"]
            Types["TypeScript Types"]
            TOTP["Scanner & TOTP Logic"]
            Client["API Client"]
        end
    end

    API --> DB[(PostgreSQL)]
    API --> Cache[(Redis)]
    API --> Search[(Meilisearch)]
    API --> Mail["Email Service"]
    API --> Jaeger["Jaeger (Tracing)"]
    API --> Prometheus["Prometheus (Metrics)"]
    Prometheus --> Grafana["Grafana (Dashboards)"]

    Web --> Client
    MobileDemo --> Client
    UserApp --> Client
    ManagerApp --> Client

    Client --> API
```

### Authentication Flow / Flujo de Autenticación

```mermaid
sequenceDiagram
    participant User
    participant App
    participant API
    participant DB

    User->>App: Login (Email/Password)
    App->>API: POST /auth/login
    API->>DB: Verify credentials
    
    alt 2FA Enabled
        API-->>App: 2FA Required
        User->>App: Enter TOTP code
        App->>API: POST /auth/verify-2fa
    end
    
    API->>DB: Create Session & Refresh Token
    API-->>App: JWT Access Token + Refresh Token
```

### Ticket Validation Flow (Scanner) / Flujo de Validación de Entradas

> Implemented: TOTP QR, scanner REST API, offline hash cache (AES-256-GCM), sync queue. See [`SCANNER_BEHAVIOUR.md`](SCANNER_BEHAVIOUR.md).

```mermaid
flowchart TD
    Start["Scan QR Code"] --> Decode["Decode QR Payload"]
    Decode --> Connectivity{"Network Status?"}
    
    Connectivity -- "Online" --> APIVerify["POST /api/scanner/verify"]
    APIVerify --> Result{"Result?"}
    Result -- "valid" --> Valid["Valid: Green"]
    Result -- "used" --> Used["Already Used: Orange"]
    Result -- "invalid" --> Invalid["Invalid: Red"]
    
    Connectivity -- "Offline" --> HashCache["Check Local Hash Cache"]
    HashCache --> InCache{"Found?"}
    InCache -- "No" --> Manual["Manual Check: Amber"]
    InCache -- "Yes" --> LocalUsed{"Already used locally?"}
    LocalUsed -- "Yes" --> Used
    LocalUsed -- "No" --> LocalValid["Valid: Green + Sync Pending"]
    LocalValid --> SyncQueue["Add to SQLite Sync Queue"]
```

### Entity Relationship (High Level) / Relación de Entidades

```mermaid
erDiagram
    USER ||--o{ COMPANY_ROLE : "has"
    COMPANY ||--o{ COMPANY_ROLE : "has"
    COMPANY ||--o{ EVENT : "organizes"
    COMPANY ||--o{ VENUE : "manages"
    EVENT ||--o| VENUE : "takes place at"
    EVENT ||--o{ TICKET : "issues"
    USER ||--o{ TICKET : "owns"
    USER ||--o{ AUDIT_LOG : "triggers"
```

---

## Prerequisites / Requisitos previos

| Program | Version | Notes |
| :--- | :--- | :--- |
| Docker Desktop | Latest | Runs PostgreSQL, Redis, Meilisearch, Mailhog |
| Elixir | 1.15+ | <https://elixir-lang.org/install.html> |
| Erlang/OTP | 26+ | <https://www.erlang.org/downloads> |
| Node.js | 22+ | For web and mobile apps |
| Git | Any | |

### Windows — C compiler required / Compilador C requerido

`bcrypt_elixir` is a C NIF. Without a C compiler, `mix deps.compile` will fail.

#### Option A — Visual Studio Build Tools (recommended, free)

1. Download from <https://visualstudio.microsoft.com/visual-cpp-build-tools/>
2. Select "Desktop development with C++"
3. Ensure MSVC, Windows SDK, and CMake are checked
4. `start.bat`, `compile_bcrypt.bat`, and `compile_deps.bat` auto-detect `vcvarsall.bat` with `vswhere` plus common fallback paths
5. Optional per-developer override: create a repo-root `.env.local` with `VCVARSALL=...`, `ERLANG_HOME=...`, `ELIXIR_HOME=...`, and/or `ZENY_TEMP_DIR=...`

#### Option B — Docker only

Run everything inside Docker containers, no C compiler needed on the host.

### Installing Elixir + Erlang / Instalación de Elixir + Erlang

**Windows:**

```powershell
winget install Erlang.OTP
winget install Elixir.Elixir
```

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
asdf plugin add erlang && asdf plugin add elixir
asdf install erlang 26.2 && asdf install elixir 1.15.7-otp-26
asdf global erlang 26.2 && asdf global elixir 1.15.7-otp-26
```

Verify: `elixir --version` (1.15+) and `erl -version` (OTP 26+)

---

## Quick Start / Inicio rápido

**Windows:**

```bat
start.bat
```

Initializes MSVC, starts Docker services, runs `mix deps.get` + `mix ecto.setup`, launches Phoenix.

**Linux / macOS:**

```bash
chmod +x start.sh && ./start.sh
```

### Startup Scripts (recommended)

| Script | Platform | Best for | Runtime model |
| :--- | :--- | :--- | :--- |
| `start.ps1` | Windows PowerShell | **Most advanced manager** | Auto-detects `WSL` vs `native` Elixir, switchable at runtime |
| `start.bat` | Windows CMD | Native Windows flow | Elixir + Mix in Windows (no WSL) |
| `start_wsl.bat` | Windows CMD + WSL2 | Hybrid flow | API in WSL, web and mobile apps in Windows |
| `scripts/start_demo.ps1` | Windows PowerShell | **TFG demo stack** | Docker + API + web + `mobile-demo` + printed test accounts |
| `scripts/start_demo.sh` | Linux/macOS/WSL | **TFG demo stack** | Same as `start_demo.ps1` |
| `start.sh` | Linux/macOS | Unix native flow | All services in Linux/macOS |

Common commands (all scripts support equivalent actions):

```text
up | down | restart | status | logs | gates
```

PowerShell manager examples:

```powershell
.\start.ps1
.\start.ps1 -Command up -Mode auto
.\start.ps1 -Command status -Mode wsl
```

Batch examples:

```bat
start.bat up
start_wsl.bat status
```

Shell examples:

```bash
./start.sh up
./start.sh logs
```

Notes:
- All scripts write persistent logs under `logs/`.
- Live logs are process-native: service windows are the real-time source.
- Scripts detect running ports/containers and skip duplicate starts.
- If API runs in WSL, use `start_wsl.bat` or `start.ps1 -Mode wsl` so API logs/commands point to the correct runtime.

**Manual:**

```bash
docker compose -f infrastructure/docker/docker-compose.yml up -d
```

```bash
docker compose -f infrastructure/docker/docker-compose.yml up -d
bash run_in_api.sh mix deps.get
bash run_in_api.sh mix ecto.setup
bash run_in_api.sh mix phx.server
```

On Windows, always use `bash run_in_api.sh mix ...` instead of running `mix` directly in PowerShell.

---

## Service URLs / URLs de los servicios

| Service | URL | Description |
| :--- | :--- | :--- |
| API | <http://localhost:4000> | Phoenix REST + GraphQL |
| GraphiQL | <http://localhost:4000/graphiql> | Interactive GraphQL explorer |
| Health check | <http://localhost:4000/health> | Returns 200/503 with service status |
| Metrics (Prometheus scrape) | <http://localhost:4000/metrics> | Raw Prometheus metrics endpoint (port 9568 also available) |
| Web | <http://localhost:3000> | Next.js web platform |
| Backoffice | <http://localhost:3000/backoffice> | Admin UI (unified web app, not a separate port) |
| Mailhog UI | <http://localhost:8025> | Catches all outgoing emails in dev |
| Meilisearch | <http://localhost:7700> | Search engine dashboard |
| Prometheus | <http://localhost:9090> | Metrics storage and alerting |
| Grafana | <http://localhost:3002> | Performance dashboards (admin / admin) |
| Jaeger UI | <http://localhost:16686> | Distributed tracing — search and inspect traces |
| PostgreSQL | `localhost:5432` | DB: `zeny_dev`, user: `postgres` |
| Redis | `localhost:6379` | Cache, sessions, rate limiting |

---

## Project Structure / Estructura del proyecto

```text
apps/
  api/              Elixir/Phoenix backend (GraphQL + REST + scanner)
  web/              Next.js unified web (public + dashboard + /backoffice/*)
  mobile-demo/      Expo TFG demo app (consumer + manager/scanner)
  mobile-user/      Expo consumer app (reference)
  mobile-manager/   Expo manager + scanner app (ZENY Manager)
packages/
  ui/               Shared React components (shadcn/ui)
  mobile-ui/        Shared mobile UI (Liquid Glass)
  types/            Shared TypeScript types
  api-client/       GraphQL client + generated types
  auth/             Shared auth helpers
  config/           Shared ESLint, Prettier, TS configs
  totp/             TOTP/scanner crypto helpers
infrastructure/
  docker/           Docker Compose for local dev
  k8s/              Kubernetes manifests
  nginx/            Reverse proxy config
```

---

## Docker / Servicios Docker

```bash
# Start all services / Iniciar todos los servicios
docker compose -f infrastructure/docker/docker-compose.yml up -d
```

```bash
# Stop / Detener
docker compose -f infrastructure/docker/docker-compose.yml down
```

```bash
# View logs / Ver logs
docker compose -f infrastructure/docker/docker-compose.yml logs -f
```

```bash
# Wipe all data / Borrar todos los datos
docker compose -f infrastructure/docker/docker-compose.yml down -v
docker compose -f infrastructure/docker/docker-compose.yml up -d
```

### Services included / Servicios incluidos

| Container | Image | Purpose |
| :--- | :--- | :--- |
| `zeny-postgres` | `postgres:16` | Primary database |
| `zeny-redis` | `redis:7` | Cache, sessions, rate limiting |
| `zeny-meilisearch` | `getmeili/meilisearch:v1.11` | Full-text search engine |
| `zeny-mailhog` | `mailhog/mailhog:v1.0.1` | Email catcher (dev only) |
| `zeny-prometheus` | `prom/prometheus:v2.51.0` | Metrics scraping and alerting rules |
| `zeny-grafana` | `grafana/grafana:10.4.0` | Performance dashboards — response times, DB, cache, memory |
| `zeny-jaeger` | `jaegertracing/all-in-one:1.57` | Distributed tracing UI + OTLP collector |
| `zeny-blackbox-exporter` | `prom/blackbox-exporter:v0.25.0` | HTTP probe for uptime monitoring (`--profile monitoring` only) |

### Jaeger — Distributed Tracing

Jaeger collects OpenTelemetry traces from the Phoenix API and lets you inspect request spans, latency breakdowns, and cross-service call chains.

- **UI**: <http://localhost:16686> — search traces by service, operation, tags, or duration
- **OTLP receiver**: `http://localhost:4318` — the Phoenix API sends traces here automatically
- The API injects a `trace_id` into every structured log line and Sentry event, so you can jump from a log entry directly to the full trace

```bash
# Start Jaeger alongside the rest of the stack
docker compose -f infrastructure/docker/docker-compose.yml up -d jaeger

# Or start the full monitoring stack at once
docker compose -f infrastructure/docker/docker-compose.yml up -d prometheus grafana jaeger
```

To enable the optional Blackbox Exporter (uptime probing):

```bash
docker compose -f infrastructure/docker/docker-compose.yml --profile monitoring up -d
```

---

## Documentation / Documentación

| File | Purpose |
| :--- | :--- |
| `AGENTS.md` | Operating instructions for contributors and AI agents |
| `STACK.md` | Technology choices and rationale |
| `CONTEXT.md` | Current system state, known gotchas |
| `ROADMAP.md` | Phase status and milestone tracking |
| `SCANNER_BEHAVIOUR.md` | Scanner mode functional contract |
| `apps/api/README.md` | Backend API — setup, commands, structure |

---

## Troubleshooting / Solución de problemas

**Agent terminal environment (Kiro / AI agents)**
The Kiro agent terminal runs inside WSL (Ubuntu), not PowerShell. WSL uses `asdf`-managed Elixir 1.15+. PowerShell has an older Elixir (1.14) — always run `mix` commands from WSL. The `cwd` parameter in Kiro tool calls is converted to a Windows path and fails in WSL; use the `run_in_api.sh` helper script at the repo root instead.

**bcrypt_elixir fails to compile / NIF errors in WSL**
If tests fail with `Bcrypt.Base.gen_salt/2 undefined`, the NIF was compiled for Windows but not WSL. `build-essential` is already installed — just recompile:

```bash
bash run_in_api.sh mix deps.compile bcrypt_elixir --force
bash run_in_api.sh env MIX_ENV=test mix deps.compile bcrypt_elixir --force
```

**bcrypt_elixir fails to compile on Windows (native)**
Install Visual Studio Build Tools with "Desktop development with C++". `start.bat` handles MSVC initialization automatically.

**mix ecto.setup fails, database already exists**
Run `mix ecto.reset` to drop and recreate.

**Docker services not starting**
Make sure Docker Desktop is running. Check logs:

```bash
docker compose -f infrastructure/docker/docker-compose.yml logs
```

**Tests are slow**
Use `mix test.fast` for unit tests only (~2s). Full `mix test` runs property-based tests (~2min due to bcrypt in DB inserts).

**Nx fails with `FOREIGN KEY constraint failed` (SQLite)**
The local Nx cache is corrupted. This does NOT affect test results — Jest runs correctly. Fix it with:

```powershell
pnpm exec nx reset
Remove-Item -Recurse -Force ".nx\cache" -ErrorAction SilentlyContinue
```

Nx will rebuild the cache automatically on the next run. Make sure `NX_CLOUD_ACCESS_TOKEN` is set in your environment (it lives in `.env`) — without it, Nx Cloud cache is skipped and results are cached locally only.

**Mobile tests fail with `react-native/jest-preset` not found**
React Native 0.85 moved the Jest preset to a separate package. Ensure `@react-native/jest-preset` is installed as a devDependency in the mobile apps. If tests fail with babel-plugin-codegen errors, mock `expo-router` in tests that import screen components — the native navigator chain triggers transforms that fail in Jest.
