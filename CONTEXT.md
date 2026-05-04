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
  - Company management pages: create, detail, logo upload, invite/remove managers (task 39.6 ✅)
  - Event management pages: events list, create, detail/edit, publish/archive actions (task 39.7 ✅)
  - Component tests: EventVisibilityBadge, EventCard, EventForm, CompanyForm (task 39.8 ✅)
- **`apps/mobile-user`**: Scaffolded (task 40 ✅). Expo SDK 52, Expo Router v4. Auth (login/register + SecureStore), home screen, search, event detail, tickets list, ticket detail, profile edit.
- **`apps/mobile-manager`**: Scaffolded and implemented (task 41 ✅). Expo SDK 52, Expo Router v4. Auth (login + SecureStore), events list with publish/archive actions, event detail with inline edit, create event form, company detail with manager list, profile + logout. Token store tests included.
  - `MY_COMPANY_EVENTS_QUERY` and `MY_COMPANY_QUERY` added to `@zeny/api-client`.

### Search Integration (`apps/api/`)

- **Meilisearch**: Fully integrated (Phase 5 complete ✅)
  - `lib/zeny/search.ex`: client, `index_event/1`, `remove_event/1`, `search_events/1`
  - `workers/search_index_worker.ex` + `workers/search_sync_worker.ex`
  - GraphQL `events` query supports `search` parameter with DB fallback

---

## What Is Missing / In Progress

- **Phase 6 (in progress)**: Frontend applications
  - `apps/web` task 39: ✅ complete (auth, events, profile, companies, event management, tests)
  - `apps/mobile-user` task 40: ✅ complete (scaffolded, auth, event browsing, profile, tests)
  - `apps/mobile-manager` task 41: ✅ complete (scaffolded, auth, event management, company screens, tests)
  - Backoffice app task 42: task 42.1 ✅ (scaffold complete — Next.js 14, App Router, TailwindCSS, Nx targets, auth/apollo providers, admin layout with sidebar, dashboard/users/companies/audit-logs pages, 13 tests passing)
  - Backoffice app task 42.2 ✅ (auth guard complete — LoginForm with react-hook-form+zod, useAuth hook, role guard enforcing SUPERADMIN/SUPPORT only, AuthProvider with silent refresh + role check, sidebar with logout button, 32 tests passing)
  - Backoffice app task 42.3 ✅ (user management complete — user detail page with profile info, company roles table, role assignment UI for SUPERADMIN; backend `update_global_role` mutation + Ecto changeset + audit log; `UPDATE_GLOBAL_ROLE_MUTATION` in api-client; 43 tests passing)
  - Backoffice app task 42.4 ✅ (company management complete — company detail page with logo, description, contact info, website link, managers table with role badges and "view user" links; 55 tests passing)
  - Backoffice app task 42.5 ✅ (audit log viewer complete — filters by userId/resourceType/action/date range, pagination, expandable metadata rows, user links to detail page; 68 tests passing)
  - Backoffice app task 42.6 ✅ (system health dashboard complete — HealthDashboard client component fetches /health, shows per-service status cards aligned with actual API response shape, auto-refreshes every 30s, manual refresh button; 78 tests passing)
  - Accessibility task 43: ✅ complete — semantic HTML landmarks (header/nav/main/article/section/aside/dl), ARIA labels on all interactive elements, skip-to-content link, visible focus rings via `:focus-visible`, `--success` CSS variable for WCAG AA contrast on dark backgrounds, screen reader support on all mobile screens (accessibilityRole/Label/Hint/State)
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

### Mobile User App (`apps/mobile-user`)

- **OAuth deferred**: Google + Apple Sign-In not implemented. Backend has `ueberauth` support. Needs `expo-auth-session` + `expo-web-browser`.
- **Purchase flow missing**: "Comprar entradas" button in event detail is a no-op `Pressable`. Needs Stripe/payment integration.
- **Marketplace screen missing**: `app/marketplace/` has only `.gitkeep`. No screen implemented.
- **Artist screen missing**: `app/artist/[id]/` has only `.gitkeep`. No screen implemented.
- **Pagination / infinite scroll**: Home and tickets screens use `limit/offset` but don't load more on scroll. Add `onEndReached` + offset increment.
- **Loading skeletons**: All loading states use `ActivityIndicator`. Replace with `SkeletonPlaceholder` for perceived performance.
- **MY_TICKETS_QUERY / TICKET_QUERY**: Added to api-client but the backend has no `myTickets`/`ticket` GraphQL resolvers yet — these will fail until Phase 7 implements the tickets domain.
- **api-client offset pagination**: `EVENTS_QUERY` uses `items/total/hasNextPage` (offset) despite CLAUDE.md requiring cursor pagination. Deuda técnica — must be migrated when backend aligns.

### Mobile Manager App (`apps/mobile-manager`)

- **`MY_COMPANY_EVENTS_QUERY`**: Requires a `myCompanyEvents` GraphQL resolver on the backend — not yet implemented. Will fail until Phase 7+ adds this resolver. Fallback: use `events` query filtered by `companyId`.
- **`MY_COMPANY_QUERY`**: Requires a `myCompany` GraphQL resolver — not yet implemented. Fallback: use `company(id)` query with the user's first `companyRoles` entry.
- **QR scanner deferred**: Scanner mode (react-native-vision-camera + hash cache) is Phase 8 work. The scanner tab is not included in this scaffold.
- **venueId field in create form**: Create event screen uses a raw UUID input for venueId — needs a venue picker (dropdown/search) once venue listing is wired.
- **Environment config**: Apollo client URL falls back to `localhost:4000`. Set `EXPO_PUBLIC_API_URL` in `.env`.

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
| Phase 6: Frontend Applications | in progress (tasks 39–43 ✅, task 44 checkpoint pending) |
| Phase 7: Background Jobs & Notifications | not started |
| Phase 8: Security Hardening | not started |
| Phase 9: Production Readiness | not started |

---

## Next Up

1. **Task 44** — Checkpoint — verify frontend applications

### mobile-user fixes before production (not blocking task 42)
- Add `expo-auth-session` for Google/Apple OAuth
- Implement purchase flow (Stripe or similar)
- Add marketplace and artist screens
