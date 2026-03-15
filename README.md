# ZENY

ZENY es una ticketera SaaS en la nube para gestionar eventos y venta de entradas. Ofrece un ecosistema completo con marketing, distribución, reventa segura Fan-to-Fan y control de aforos. Centrada en la experiencia móvil pero también web, combate la reventa fraudulenta con tickets digitales vinculados al smartphone y QR Cambiante.

## Architecture Summary

- **Backend**: Elixir/Phoenix — GraphQL (Absinthe) + REST webhooks, Oban background jobs
- **Web**: Next.js 14+ (App Router), TailwindCSS + shadcn/ui
- **Mobile**: Expo + React Native — `apps/mobile-user` (ZENY) and `apps/mobile-manager` (ZENY Manager)
- **Database**: PostgreSQL (primary), Redis (cache/sessions/rate-limiting), Meilisearch (search)
- **Monorepo**: Nx with npm workspaces

## Quick Start

### Prerequisites

- Docker Desktop
- Node.js 22+
- Elixir 1.15+ and Erlang/OTP 26+

### One-command startup (Windows)

```bat
start.bat
```

This copies `.env.example` to `.env` if missing, starts Docker services, runs `mix deps.get` + `mix ecto.setup`, and launches the Phoenix server.

### Manual startup

```bash
# 1. Start infrastructure services
cd infrastructure/docker
docker-compose up -d

# 2. Start the API
cd apps/api
mix deps.get
mix ecto.setup
mix phx.server
```

### Service URLs

| Service | URL |
|---|---|
| API | http://localhost:4000 |
| GraphiQL | http://localhost:4000/graphiql |
| Health check | http://localhost:4000/health |
| Metrics (Prometheus) | http://localhost:4000/metrics |
| Mailhog UI | http://localhost:8025 |
| Meilisearch | http://localhost:7700 |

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

## Documentation

| File | Purpose |
|---|---|
| `AGENTS.md` | Operating instructions for contributors and AI agents — read first |
| `STACK.md` | Technology choices and rationale |
| `CONTEXT.md` | Current system state — what is built, what is next, known gotchas |
| `ROADMAP.md` | Phase status and milestone tracking |
| `SCANNER_BEHAVIOUR.md` | Scanner mode functional contract |
| `CHANGELOG.md` | Release history (major versions only) |

## Running Quality Checks (API)

```bash
cd apps/api
mix compile --warnings-as-errors
mix credo --strict
mix test
```
