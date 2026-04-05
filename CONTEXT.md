# CONTEXT.md

Working memory for the ZENY project. Tracks what is built, what is missing, and known gotchas. Not a changelog.

---

## Current System State

### Backend API (`apps/api/`)

Fully implemented through Phase 3. The Elixir/Phoenix API has:

- **Auth**: Registration, login, JWT (RS256, Guardian), refresh tokens, password reset, phone OTP, 2FA (TOTP + backup codes), OAuth2 (Google, Apple via ueberauth), account lockout
- **RBAC**: Global roles (SUPERADMIN, SUPPORT, USER), company-scoped roles (COMPANY_ADMIN, MANAGER), Absinthe middleware for authorization
- **Users**: Profile management, avatar upload (S3), account deletion (anonymization), data export (async Oban job)
- **Companies**: Creation, update, logo upload, manager invitation system (token-based, 7-day expiry), manager removal
- **Venues**: Full CRUD with authorization, capacity validation, coordinate storage
- **Audit logging**: Immutable audit_logs table, logged for all sensitive operations
- **Sessions**: Device tracking, session listing, revocation, auto-cleanup (Oban)
- **Background jobs**: Oban workers for email, image processing, data export, session cleanup
- **Storage**: ExAws S3 integration, image variants (thumbnail/small/medium), EXIF stripping
- **Health/metrics**: `/health` endpoint, Prometheus `/metrics`, telemetry handlers
- **GraphQL schema**: Full Absinthe schema for auth, users, companies, venues

Phase 4 is in progress — venues are done, events (tasks 31-34) are pending.

### Shared Packages (`packages/`)

- **`@zeny/config`**: Complete. ESLint base config, Prettier config, TypeScript base config.
- **`@zeny/ui`**: Complete. shadcn/ui-style components: Button (CVA variants), Input, Card (+ sub-components), Dialog (Radix), Form (FormItem, FormLabel, FormControl, FormDescription, FormMessage, FormField), `cn()` utility. Tailwind config with ZENY brand colors. Nx project.json configured.
- **`@zeny/types`**: Complete. Enums (Role, EventVisibility, VenueLayoutType, Language, Theme), domain model interfaces (User, Company, Event, Venue, Session, CompanyRole, NotificationPreferences, AuthPayload), API utility types (PaginatedResult, ApiError, GraphQLErrorResponse). Nx project.json configured.
- **`@zeny/api-client`**: Complete. Apollo Client instance with auth link (`setAuthToken` helper), GraphQL Code Generator config (points at `GRAPHQL_SCHEMA_URL` env var, fallback `localhost:4000/graphql`), typed operation documents for auth, users, companies, events, and venues. Nx project.json with `codegen` and `typecheck` targets. Run `npm run codegen` after the API is running to generate typed hooks.
- **`packages/totp`**: Exists but not yet implemented - scanner phase.

### Frontend Apps (`apps/`)

- **`apps/web`**: Scaffolded and partially implemented (Phase 6 in progress).
  - Next.js 14+ App Router with route groups: `(auth)`, `(public)`, `(dashboard)`, `(account)`
  - Auth pages: login, register, forgot-password (task 39.2 ✅)
  - Apollo Client with auth link + token refresh (task 39.3 ✅)
  - Event browsing: events list + detail pages with search/filters (task 39.4 ✅)
  - User profile page: avatar upload, profile form, sessions list (task 39.5 ✅)
  - Pending: company management pages (39.6), event management pages (39.7), component tests (39.8)
- **`apps/mobile-user`**: Not scaffolded. Phase 6 task 40.
- **`apps/mobile-manager`**: Not scaffolded. Phase 6 task 41.

### Search Integration (`apps/api/`)

- **Meilisearch**: Fully integrated (Phase 5 complete ✅)
  - `lib/zeny/search.ex`: client, `index_event/1`, `remove_event/1`, `search_events/1`
  - `workers/search_index_worker.ex` + `workers/search_sync_worker.ex`
  - GraphQL `events` query supports `search` parameter with DB fallback

---

## What Is Missing / In Progress

- **Phase 6 (in progress)**: Frontend applications
  - `apps/web` tasks 39.6–39.8: company pages, event management pages, component tests
  - `apps/web` tasks 40–43: consumer mobile, manager mobile, backoffice, accessibility
- **Phase 7**: Background jobs & notifications (Oban email workers, templates)
- **Phase 8**: Security hardening (rate limiting, GraphQL depth/complexity limits, CSRF/XSS)
- **Phase 9**: Production readiness (Kubernetes, seeding, performance testing, monitoring)
- **`packages/totp`**: Scanner crypto engine — stubs only, not implemented

---

## Known Gotchas

### Windows / WSL

- Always use `bash run_in_api.sh mix <cmd>` - never `cd apps/api && mix`. The `cwd` param in tool calls converts to Windows path and fails in WSL.
- Repo path contains `!TFG` - triggers bash history expansion. Use the helper script.
- `bcrypt_elixir` NIF must be compiled separately for WSL: `bash run_in_api.sh mix deps.compile bcrypt_elixir --force`

### Elixir / Phoenix

- Oban test mode: use `testing: :manual` in `config/test.exs` - `:inline` breaks `assert_enqueued/1`
- Redix pool names: `:redix_pool_0` through `:redix_pool_4`. Catch `:exit` alongside `rescue` for `:noproc`
- Gettext: `use Gettext.Backend, otp_app: :zeny` (not `use Gettext`)
- Migrations: avoid duplicate index names - `unique_index` and `index` on same column generate same name
- Authorization: check resource existence before authorization - return `{:error, :not_found}` before `{:error, :unauthorized}`
- Heredocs: strip `\r\n` with `~r/\r?\n/` not `\n`

### Shared Packages

- `@zeny/ui` uses `"moduleResolution": "bundler"` in tsconfig - requires a bundler (Next.js, Vite, Metro) to consume. Not suitable for direct Node.js require.
- `@zeny/ui` Form components are minimal wrappers - consuming apps wire `react-hook-form` themselves. `FormField` is a passthrough; full RHF integration (Controller, useFormContext) must be added in the consuming app.
- Run `npm install` from workspace root before typechecking packages - peer deps (react, react-dom) must be resolved.

---

## Phase Status

| Phase | Status |
|-------|--------|
| Phase 1: Core Infrastructure | completed |
| Phase 2: Authentication & Authorization | completed |
| Phase 3: User & Company Management | completed |
| Phase 4: Event & Venue Management | completed |
| Phase 5: Search & Discovery (Meilisearch) | completed |
| Phase 6: Frontend Applications | in progress (task 39.5 done, 39.6 next) |
| Phase 7: Background Jobs & Notifications | not started |
| Phase 8: Security Hardening | not started |
| Phase 9: Production Readiness | not started |

---

## Next Up

1. **Task 39.6** — Build company management pages (company creation, edit, logo upload, manager invitation)
2. **Task 39.7** — Build event management pages (create, edit, publish/archive)
3. **Task 39.8** — Write component tests for auth forms, event cards, profile forms
