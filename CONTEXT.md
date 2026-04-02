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

- **`apps/web`**: Not scaffolded. Directory structure exists (app/, components/, lib/) but no files. Phase 5.
- **`apps/mobile-user`**: Not scaffolded. Phase 5.
- **`apps/mobile-manager`**: Not scaffolded. Phase 5.

---

## What Is Missing / In Progress

- **Phase 4**: Event management (tasks 31-34) - event CRUD, listing/filtering, Meilisearch search, GraphQL schema for events
- **Phase 5**: All frontend apps (web, mobile-user, mobile-manager)
- **Phase 6**: Security hardening (rate limiting, GraphQL depth/complexity limits, CSRF/XSS, HTTPS enforcement)
- **Phase 7**: Kubernetes, seeding, performance testing, monitoring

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
| Phase 4: Event & Venue Management | in progress |
| Phase 5: Frontend Applications | not started |
| Phase 6: Security Hardening | not started |
| Phase 7: Production Readiness | not started |

---

## Next Up

1. Complete Phase 4: tasks 31-34 (event management, listing, search, GraphQL schema)
2. Complete task 38 shared packages: 38.2 (@zeny/types), 38.3 (@zeny/api-client) - 38.4 already done
3. Begin Phase 5: scaffold Next.js web app, wire up @zeny/ui and @zeny/api-client
