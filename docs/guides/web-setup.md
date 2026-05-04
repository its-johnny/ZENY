# Web App Setup Guide

Quick reference to get `apps/web` running locally.

## Prerequisites

- Node.js 20+ (Windows native)
- Docker Desktop running (for the API + services)
- Dependencies installed: `pnpm install` from repo root

## 1. Start Backend Services

```bash
# Start PostgreSQL, Redis, Meilisearch, Mailhog
docker compose -f infrastructure/docker/docker-compose.yml up -d

# Start the Phoenix API (runs in WSL)
bash run_in_api.sh mix phx.server
```

The API will be at **http://localhost:4000**.  
GraphiQL playground: **http://localhost:4000/graphiql**

## 2. Start the Web App

```bash
cd apps/web
pnpm run dev
```

Or via Nx from the repo root:

```bash
pnpm exec nx run web:dev
```

Web app at **http://localhost:3000**.

## 3. Environment Variables

Copy `.env.example` to `.env.local` in `apps/web/` and fill in:

```env
NEXT_PUBLIC_GRAPHQL_URL=http://localhost:4000/graphql
NEXT_PUBLIC_WS_URL=ws://localhost:4000/socket
```

## 4. Key Routes

| Route | Description |
|-------|-------------|
| `/` | Public landing page |
| `/events` | Public event listing |
| `/events/[id]` | Event detail |
| `/login` | Login |
| `/register` | Registration |
| `/forgot-password` | Password reset |
| `/profile` | User profile (requires login) |
| `/dashboard` | Manager dashboard (requires login) |
| `/companies` | Company list (requires login) |
| `/companies/new` | Create company |
| `/companies/[id]` | Company detail + team management |

## 5. First-Time Usage

1. Register an account at `/register`
2. Log in at `/login`
3. Create a company at `/companies/new`
4. From the company detail page you can:
   - Upload a logo
   - Edit company info
   - Invite managers by email
   - Remove team members

## 6. Useful Commands

```bash
pnpm exec nx run web:lint        # ESLint
pnpm exec nx run web:typecheck   # TypeScript check
pnpm exec nx run web:build       # Production build
```

## 7. Auth Flow (how tokens work)

- **Access token**: stored in memory (Zustand), lives 15 minutes
- **Refresh token**: stored in HttpOnly cookie, lives 7 days
- On page load the app auto-refreshes the access token via `/api/auth/refresh`
- On 401 responses Apollo Client retries with a fresh token automatically

## 8. Mailhog (dev email)

All emails (invitations, password resets) are captured by Mailhog in dev.  
Open **http://localhost:8025** to read them.
