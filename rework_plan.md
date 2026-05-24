# ZENY Unified Liquid Glass Implementation Plan

**Goal:** Merge the standalone backoffice into the main web app, migrate the web stack to Tailwind v4 and Next Proxy, redesign all web and mobile surfaces with a Liquid Glass + glassmorphism + Neon ZENY design language, and remove the old separate backoffice only after parity is verified.

**Architecture:** `apps/web` becomes the only web application. Admin routes live under `/backoffice/*`. Shared logic moves into focused packages: `@zeny/api-client` for GraphQL/Apollo, `@zeny/auth` for auth/role helpers, `@zeny/ui` for web UI primitives, and `@zeny/mobile-ui` for React Native primitives. The old `apps/backoffice` remains during a shadow migration and is deleted only after the new `/backoffice/*` implementation passes parity checks.

**Tech Stack:** Next.js 16 App Router, Next Proxy, Tailwind CSS v4, React, Apollo Client, GraphQL via `@zeny/api-client`, Expo SDK 55, React Native 0.83, Expo Router, Nx, pnpm, Phoenix/Absinthe API.

---

## 0. Non-Negotiable Execution Rules

- [ ] Read `AGENTS.md`, `CLAUDE.md`, `STACK.md`, `CONTEXT.md`, `ROADMAP.md`, relevant `.kiro/specs/**`, and relevant `.kiro/steering/**` before changing code.
- [ ] Treat this plan as the new product direction when it conflicts with older Kiro docs that assumed a standalone backoffice.
- [ ] Do not run local build commands. In this project, local verification means lint, typecheck, tests, and Playwright/browser checks. Builds are reserved for disabled CI/deploy workflows until Johnny explicitly enables them.
- [ ] Do not change backend scanner cryptography, TOTP semantics, offline validation behavior, or audit contracts unless a later task explicitly requires it.
- [ ] Do not remove `apps/backoffice` until the shadow `/backoffice/*` routes in `apps/web` are verified against the existing backoffice flows.
- [ ] Use Conventional Commits if committing. Never add AI attribution or `Co-Authored-By`.
- [ ] Keep `AGENTS.md` and `CLAUDE.md` identical and under 200 lines.

---

## 1. Product Decisions Locked By Johnny

- [ ] Backoffice strategy: **shadow + delete**.
  - Migrate into `apps/web` under `/backoffice/*`.
  - Keep `apps/backoffice` running during parity checks.
  - Delete `apps/backoffice` and old infra only after verification.
- [ ] Visual direction: **Apple-style Liquid Glass + glassmorphism + Neon ZENY**.
  - Use translucent layered surfaces, blur, subtle refraction/highlights, glossy borders, depth, and controlled motion.
  - Combine with the current ZENY dark neon identity: black, violet, magenta, cyan, and premium ticketing energy.
  - Backoffice must stay operational and dense. Public pages may be more expressive.
- [ ] Mobile scope: **full redesign**, not a compatibility pass.
  - Redesign both `apps/mobile-user` and `apps/mobile-manager`.
  - Preserve scanner behavior and validation contracts.
- [ ] Next.js routing convention: migrate from `middleware.ts` to `proxy.ts`.
  - Official reference: https://nextjs.org/docs/messages/middleware-to-proxy
  - Official Proxy convention: https://nextjs.org/docs/app/api-reference/file-conventions/proxy
- [ ] GitHub workflows: rewrite them for the new architecture, but leave them disabled.
  - Prefer `workflow_dispatch` only.
  - Use `on: []` only if total lockout is desired.

---

## 2. Target Architecture

### Final apps

```text
apps/
├── api/              # Phoenix/Absinthe API, unchanged unless contracts force updates
├── web/              # Public site + user dashboard + manager dashboard + backoffice
├── mobile-user/      # Consumer Expo app, redesigned
└── mobile-manager/   # Manager/scanner Expo app, redesigned
```

### Final packages

```text
packages/
├── api-client/       # GraphQL operations, Apollo factory, cache policies
├── auth/             # Role guards, redirects, session/token constants
├── config/           # Shared tooling config
├── mobile-ui/        # React Native Liquid Glass Neon primitives
├── totp/             # Scanner crypto helpers, preserve behavior
├── types/            # Stable shared domain types/enums
└── ui/               # Web UI primitives and Liquid Glass surfaces
```

### Final web route shape

```text
apps/web/app/
├── (public)/...
├── (auth)/login/page.tsx
├── (auth)/register/page.tsx
├── (dashboard)/dashboard/page.tsx
├── (dashboard)/tickets/page.tsx
├── (dashboard)/orders/page.tsx
├── (account)/profile/page.tsx
└── (backoffice)/
    └── backoffice/
        ├── layout.tsx
        ├── dashboard/page.tsx
        ├── users/page.tsx
        ├── users/[id]/page.tsx
        ├── companies/page.tsx
        ├── companies/[id]/page.tsx
        ├── events/page.tsx
        ├── events/[id]/page.tsx
        ├── audit-logs/page.tsx
        └── unauthorized/page.tsx
```

Use the physical `backoffice` segment so the URL is actually `/backoffice/*`. A route group named `(backoffice)` alone does not affect the URL.

---

## 3. Phase A - Source Of Truth And Specs

### Files

- Create: `.kiro/specs/unified-web-platform-redesign/requirements.md`
- Create: `.kiro/specs/unified-web-platform-redesign/design.md`
- Create: `.kiro/specs/unified-web-platform-redesign/tasks.md`
- Modify: `.kiro/specs/backoffice-admin-panel/requirements.md`
- Modify: `.kiro/specs/backoffice-admin-panel/design.md`
- Modify: `.kiro/specs/backoffice-admin-panel/tasks.md`
- Modify: `.kiro/specs/mobile-apps-rewrite/requirements.md`
- Modify: `.kiro/specs/mobile-apps-rewrite/design.md`
- Modify: `.kiro/specs/mobile-apps-rewrite/tasks.md`

### Steps

- [ ] Create the new Kiro spec for this initiative.
- [ ] In `requirements.md`, define acceptance criteria for:
  - unified web app
  - `/backoffice/*` admin routes
  - single login/session
  - Liquid Glass Neon design system
  - Tailwind v4 migration
  - Next Proxy migration
  - mobile full redesign
  - disabled rewritten workflows
  - docs and diagram updates
- [ ] In `design.md`, document:
  - final app/package architecture
  - auth/session flow
  - route map
  - shared package boundaries
  - UI token strategy
  - migration/cutover strategy
  - rollback strategy before deleting `apps/backoffice`
- [ ] In `tasks.md`, copy this plan into trackable checkbox tasks or link to this implementation plan.
- [ ] Mark `.kiro/specs/backoffice-admin-panel/*` as superseded by `unified-web-platform-redesign`.
- [ ] Update `.kiro/specs/mobile-apps-rewrite/*` so mobile redesign points to `@zeny/mobile-ui` and the new Liquid Glass Neon direction.

### Acceptance

- [ ] `.kiro` no longer presents standalone backoffice as the future architecture.
- [ ] The new spec is the authoritative source for this migration.

---

## 4. Phase B - Shared Package Boundaries

### Files

- Create: `packages/auth/package.json`
- Create: `packages/auth/project.json`
- Create: `packages/auth/tsconfig.json`
- Create: `packages/auth/src/index.ts`
- Create: `packages/auth/src/roles.ts`
- Create: `packages/auth/src/redirects.ts`
- Create: `packages/auth/src/session.ts`
- Modify: `packages/api-client/src/client.ts`
- Create: `packages/api-client/src/create-zeny-apollo-client.ts`
- Create: `packages/api-client/src/cache-policies.ts`
- Modify: `packages/api-client/src/index.ts`
- Modify: `packages/api-client/src/operations/admin.ts`
- Modify: `packages/ui/package.json`
- Modify: `packages/ui/src/index.ts`
- Create: `packages/mobile-ui/package.json`
- Create: `packages/mobile-ui/project.json`
- Create: `packages/mobile-ui/tsconfig.json`
- Create: `packages/mobile-ui/src/index.ts`

### Decisions

- [ ] Apollo belongs in `@zeny/api-client`, not `@zeny/auth`.
- [ ] `@zeny/auth` must be framework-light and safe for web/mobile imports.
- [ ] `@zeny/ui` is web-only.
- [ ] `@zeny/mobile-ui` is React Native-only.
- [ ] Do not move admin business components into `@zeny/ui`; keep them under `apps/web/components/backoffice`.

### `@zeny/auth`

- [ ] Export role helpers:
  - `isBackofficeRole(role)`
  - `isManagerRole(role)`
  - `isPlatformUserRole(role)`
  - `canAccessBackoffice(user)`
  - `canAccessManagerDashboard(user)`
- [ ] Export redirects:
  - `getDefaultPostLoginPath(user)`
  - `resolveSafePostLoginPath(user, nextPath)`
- [ ] Export constants:
  - `WEB_REFRESH_TOKEN_COOKIE = 'zeny_refresh_token'`
  - `BACKOFFICE_PATH_PREFIX = '/backoffice'`
- [ ] Use `Role` from `@zeny/types` instead of duplicating enums.

### `@zeny/api-client`

- [ ] Add `createZenyApolloClient(config)` with:
  - `graphqlUrl`
  - `getAccessToken`
  - `setAccessToken`
  - `refreshAccessToken`
  - `onUnauthorized`
  - optional `cachePolicies`
- [ ] Move shared `fetchWithAbortGuard`, `normalizeGraphqlUrl`, auth link, refresh link, and cache policies out of app-specific clients.
- [ ] Preserve the backoffice cache behavior that avoids duplicated connection edges for paginated users/events.
- [ ] Update the `admin.ts` comment from "Used exclusively by apps/backoffice" to "Used by the unified web backoffice under apps/web/app/(backoffice)/backoffice".

### `@zeny/ui`

- [ ] Add web primitives:
  - `Badge`
  - `Skeleton`
  - `Tabs`
  - `DropdownMenu`
  - `Avatar`
  - `EmptyState`
  - `StatCard`
  - `DataTableShell`
  - `Toast`
- [ ] Add Liquid Glass primitives:
  - `GlassPanel`
  - `GlassNav`
  - `GlassModalSurface`
  - `GlassToolbar`
- [ ] Keep components generic. No admin-specific GraphQL or business rules in this package.

### `@zeny/mobile-ui`

- [ ] Add native tokens:
  - colors
  - spacing
  - radii
  - typography
  - shadows/elevation
  - blur/fallback surface values
- [ ] Add native primitives:
  - `Screen`
  - `Surface`
  - `GlassSurface`
  - `Text`
  - `Button`
  - `Input`
  - `Badge`
  - `EmptyState`
  - `Skeleton`
  - `ListRow`
  - `MetricCard`
  - `EventCard`
  - `TicketCard`
  - `ScannerStatus`
- [ ] Use `StyleSheet` and `expo-blur` where appropriate.
- [ ] Provide opaque fallbacks for Android or low-performance devices.

### Acceptance

- [ ] App-specific Apollo clients become thin wrappers around `@zeny/api-client`.
- [ ] Role checks no longer live only inside `apps/backoffice`.
- [ ] UI packages reduce duplication without absorbing business logic.

---

## 5. Phase C - Tailwind v4 And Liquid Glass Tokens

### Files

- Modify: `apps/web/package.json`
- Modify: `apps/web/postcss.config.js` or replace with `apps/web/postcss.config.mjs`
- Modify: `apps/web/app/globals.css`
- Modify: `apps/web/next.config.js`
- Modify: `packages/ui/package.json`
- Modify: `packages/ui/src/lib/utils.ts` if Tailwind merge config requires changes
- Keep until deletion: `apps/backoffice/tailwind.config.js`
- Keep until deletion: `apps/backoffice/postcss.config.js`

### Tailwind v4 requirements

- [ ] Use `tailwindcss@^4`.
- [ ] Use `@tailwindcss/postcss`.
- [ ] Remove Tailwind v3-only PostCSS plugin usage.
- [ ] Replace `@tailwind base; @tailwind components; @tailwind utilities;` with:

```css
@import "tailwindcss";
```

- [ ] Use explicit sources:

```css
@source "../**/*.{ts,tsx}";
@source "../../packages/ui/src/**/*.{ts,tsx}";
```

- [ ] Use the correct dark variant:

```css
@custom-variant dark (&:where(.dark, .dark *));
```

- [ ] Do not use the old incorrect form `@variant dark (&.dark);`.

### Liquid Glass Neon tokens

- [ ] Define CSS variables for:
  - deep background
  - elevated background
  - glass background
  - glass border
  - glass highlight
  - neon violet
  - neon magenta
  - neon cyan
  - focus ring
  - danger/success/warning/info
  - blur strength
  - glow strength
- [ ] Add reusable classes or component styles for:
  - `glass-panel`
  - `glass-nav`
  - `glass-sheet`
  - `neon-focus`
  - `liquid-highlight`
  - `noise-overlay`
- [ ] Add `@supports not (backdrop-filter: blur(1px))` fallback styles.
- [ ] Keep text contrast accessible. Glass must never make text unreadable.

### Acceptance

- [ ] `apps/web` uses Tailwind v4 syntax only.
- [ ] `packages/ui` classes are detected by Tailwind v4.
- [ ] Liquid Glass styles degrade to opaque surfaces when blur is unsupported.

---

## 6. Phase D - Next Middleware To Proxy Migration

### Files

- Rename: `apps/web/middleware.ts` -> `apps/web/proxy.ts`
- Modify tests that import or refer to middleware by filename/name.

### Steps

- [ ] Rename the file to `proxy.ts`.
- [ ] Rename exported function:

```ts
export function proxy(request: NextRequest) {
  // preserve existing behavior
}
```

- [ ] Keep `export const config = { matcher: [...] }`.
- [ ] Add `/backoffice` to protected path handling.
- [ ] Keep locale handling behavior intact.
- [ ] Avoid heavy role verification inside Proxy. Proxy should check cookie presence and redirect unauthenticated users. Fine-grained role authorization belongs in app guards and backend GraphQL.
- [ ] Update test names and imports from `middleware` to `proxy`.
- [ ] Add a regression test for:
  - unauthenticated `/backoffice/dashboard` redirects to `/login?next=/backoffice/dashboard`
  - authenticated cookie presence allows request to proceed
  - public `/events` still proceeds
  - `/api/*`, `_next/static`, `_next/image`, and favicon remain excluded

### Acceptance

- [ ] No `apps/web/middleware.ts` remains.
- [ ] `apps/web/proxy.ts` owns the previous behavior plus `/backoffice`.
- [ ] The migration matches Next 16 guidance.

---

## 7. Phase E - Unified Auth And Session Flow

### Files

- Modify: `apps/web/app/(auth)/login/page.tsx`
- Modify: `apps/web/app/(auth)/register/page.tsx`
- Modify: `apps/web/lib/auth/cookies.ts`
- Modify: `apps/web/lib/auth/token-store.ts`
- Modify: `apps/web/lib/auth/auth-provider.tsx`
- Modify: `apps/web/lib/apollo/client.ts`
- Modify: `apps/web/app/api/auth/refresh/route.ts`
- Modify: `apps/web/app/api/auth/set-refresh/route.ts`
- Modify: `apps/web/app/api/auth/logout/route.ts`
- Create: `apps/web/components/auth/auth-redirect.tsx` if needed
- Create: `apps/web/components/backoffice/backoffice-auth-gate.tsx`

### Session rules

- [ ] Use only `zeny_refresh_token` in the unified web app.
- [ ] Do not use `zeny_backoffice_refresh_token` in new `/backoffice/*` routes.
- [ ] Keep the old cookie only inside `apps/backoffice` during shadow mode.
- [ ] Use strict cookie options from the existing web security helper instead of inline weaker options.
- [ ] Ensure refresh route returns enough user/session data to route by role.

### Login redirects

- [ ] If `next` starts with `/backoffice`, only allow redirect when `canAccessBackoffice(user)` is true.
- [ ] If no safe `next` is present:
  - `SUPERADMIN` or `SUPPORT` -> `/backoffice/dashboard`
  - `COMPANY_ADMIN` or `MANAGER` -> `/dashboard`
  - default user -> `/dashboard` or tickets area, matching existing app behavior
- [ ] If an unauthorized user tries `/backoffice/*`, redirect to `/backoffice/unauthorized` or a unified unauthorized page.

### Acceptance

- [ ] One web login controls public, dashboard, manager, and backoffice surfaces.
- [ ] Admin users do not need a separate backoffice login.
- [ ] Non-admin users cannot access backoffice UI and backend mutations still enforce roles.

---

## 8. Phase F - Shadow Backoffice Migration Into Web

### Files

- Create: `apps/web/app/(backoffice)/backoffice/layout.tsx`
- Create/migrate: `apps/web/app/(backoffice)/backoffice/dashboard/page.tsx`
- Create/migrate: `apps/web/app/(backoffice)/backoffice/users/page.tsx`
- Create/migrate: `apps/web/app/(backoffice)/backoffice/users/[id]/page.tsx`
- Create/migrate: `apps/web/app/(backoffice)/backoffice/companies/page.tsx`
- Create/migrate: `apps/web/app/(backoffice)/backoffice/companies/[id]/page.tsx`
- Create/migrate: `apps/web/app/(backoffice)/backoffice/events/page.tsx`
- Create/migrate: `apps/web/app/(backoffice)/backoffice/events/[id]/page.tsx`
- Create/migrate: `apps/web/app/(backoffice)/backoffice/audit-logs/page.tsx`
- Create: `apps/web/app/(backoffice)/backoffice/unauthorized/page.tsx`
- Create/migrate: `apps/web/components/backoffice/**`
- Create/migrate: `apps/web/lib/backoffice/**`
- Modify: `apps/web/messages/es.json`
- Modify: `apps/web/messages/en.json`

### Migration mapping

```text
apps/backoffice/app/(admin)/dashboard/page.tsx       -> apps/web/app/(backoffice)/backoffice/dashboard/page.tsx
apps/backoffice/app/(admin)/users/page.tsx           -> apps/web/app/(backoffice)/backoffice/users/page.tsx
apps/backoffice/app/(admin)/users/[id]/page.tsx      -> apps/web/app/(backoffice)/backoffice/users/[id]/page.tsx
apps/backoffice/app/(admin)/companies/page.tsx       -> apps/web/app/(backoffice)/backoffice/companies/page.tsx
apps/backoffice/app/(admin)/companies/[id]/page.tsx  -> apps/web/app/(backoffice)/backoffice/companies/[id]/page.tsx
apps/backoffice/app/(admin)/events/page.tsx          -> apps/web/app/(backoffice)/backoffice/events/page.tsx
apps/backoffice/app/(admin)/events/[id]/page.tsx     -> apps/web/app/(backoffice)/backoffice/events/[id]/page.tsx
apps/backoffice/app/(admin)/audit-logs/page.tsx      -> apps/web/app/(backoffice)/backoffice/audit-logs/page.tsx
```

### Required route rewrites

- [ ] Change old admin hrefs:
  - `/dashboard` -> `/backoffice/dashboard`
  - `/users` -> `/backoffice/users`
  - `/companies` -> `/backoffice/companies`
  - `/events` -> `/backoffice/events`
  - `/audit-logs` -> `/backoffice/audit-logs`
- [ ] Change route pushes in migrated pages:
  - `router.push('/users/...')` -> `router.push('/backoffice/users/...')`
  - `router.push('/companies/...')` -> `router.push('/backoffice/companies/...')`
  - `router.push('/events/...')` -> `router.push('/backoffice/events/...')`
- [ ] Replace backoffice-specific Apollo client imports with the unified web Apollo client.
- [ ] Replace backoffice auth imports with `@zeny/auth` helpers and web auth provider.
- [ ] Merge i18n keys into web messages without losing existing public/dashboard translations.

### Acceptance

- [ ] Existing `apps/backoffice` still works during this phase.
- [ ] New `/backoffice/*` routes work in `apps/web`.
- [ ] No admin route accidentally resolves to the user dashboard.

---

## 9. Phase G - Web Liquid Glass Redesign

### Files

- Modify: `apps/web/app/layout.tsx`
- Modify: `apps/web/app/(public)/layout.tsx`
- Modify: `apps/web/app/(public)/page.tsx`
- Modify: `apps/web/app/(public)/header.tsx`
- Modify: `apps/web/app/(public)/events/page.tsx`
- Modify: `apps/web/app/(public)/events/[id]/page.tsx`
- Modify: `apps/web/app/(dashboard)/layout.tsx`
- Modify: `apps/web/app/(dashboard)/dashboard/page.tsx`
- Create/modify: `apps/web/app/(dashboard)/tickets/page.tsx`
- Create/modify: `apps/web/app/(dashboard)/orders/page.tsx`
- Modify: `apps/web/components/features/**`
- Create: `apps/web/components/shared/footer.tsx`
- Create: `apps/web/components/shared/mobile-nav.tsx`
- Create: `apps/web/components/shared/liquid-background.tsx`

### Public web

- [ ] Make the first screen useful: event discovery/search is primary, not a generic marketing-only hero.
- [ ] Use real event imagery when available; use polished generated/gradient fallbacks only when no image exists.
- [ ] Add Liquid Glass header with mobile drawer.
- [ ] Add event cards with neon accents, strong hierarchy, and accessible contrast.
- [ ] Add responsive event grid:
  - 1 column mobile
  - 2 columns tablet
  - 3 columns desktop
- [ ] Add sticky mobile purchase CTA on event detail.

### Dashboard

- [ ] Replace desktop-only sidebar assumptions.
- [ ] Use mobile bottom nav or drawer for small screens.
- [ ] Add user tickets/orders entry points.
- [ ] Use Liquid Glass panels only where they improve hierarchy.

### Backoffice design

- [ ] Keep density high and marketing copy low.
- [ ] Use Liquid Glass for nav/sidebar/surfaces, but tables must remain readable.
- [ ] Convert tables to responsive list/card rows on mobile.
- [ ] Provide loading, empty, error, and permission states for every admin page.

### Acceptance

- [ ] Web works cleanly at 375px, 768px, 1280px, and 1440px.
- [ ] No overflowing buttons, clipped labels, unreadable glass text, or incoherent overlapping UI.
- [ ] Backoffice remains a work tool, not a decorative landing page.

---

## 10. Phase H - Mobile Full Redesign

### Files

- Create: `packages/mobile-ui/**`
- Modify: `apps/mobile-user/app/_layout.tsx`
- Modify: `apps/mobile-user/app/(tabs)/_layout.tsx`
- Modify: `apps/mobile-user/app/(tabs)/index.tsx`
- Modify: `apps/mobile-user/app/(tabs)/search.tsx`
- Modify: `apps/mobile-user/app/(tabs)/tickets.tsx`
- Modify: `apps/mobile-user/app/(tabs)/profile.tsx`
- Modify: `apps/mobile-user/app/event/[id].tsx`
- Modify: `apps/mobile-user/app/purchase/**`
- Modify: `apps/mobile-user/app/ticket/[id].tsx`
- Modify: `apps/mobile-user/app/marketplace.tsx`
- Modify: `apps/mobile-manager/app/_layout.tsx`
- Modify: `apps/mobile-manager/app/(tabs)/_layout.tsx`
- Modify: `apps/mobile-manager/app/(tabs)/index.tsx`
- Modify: `apps/mobile-manager/app/(tabs)/company.tsx`
- Modify: `apps/mobile-manager/app/(tabs)/scanner.tsx`
- Modify: `apps/mobile-manager/app/(tabs)/profile.tsx`
- Modify: `apps/mobile-manager/app/(scanner)/activate.tsx`
- Modify: `apps/mobile-manager/app/(scanner)/scan.tsx`
- Modify: `apps/mobile-manager/app/event/**`
- Modify: `apps/mobile-manager/app/manager/**`

### Mobile-user

- [ ] Redesign onboarding with Liquid Glass Neon brand language.
- [ ] Redesign login/register to match web identity.
- [ ] Redesign home/discovery, search, event detail, purchase, confirmation, tickets, ticket QR, marketplace, and profile.
- [ ] Use `@zeny/mobile-ui` instead of duplicated local primitives where possible.
- [ ] Preserve existing GraphQL operations and Stripe flow semantics.

### Mobile-manager

- [ ] Redesign auth, dashboard, company, event list/detail/stats, event creation, scanner tokens, scanner activation, scanner scan flow, and settings.
- [ ] Scanner screen must prioritize speed, contrast, camera visibility, offline state, torch, pending sync, and clear result feedback.
- [ ] Do not change scanner validation algorithms or crypto contracts.
- [ ] Use `@zeny/mobile-ui` primitives and tokens.

### Acceptance

- [ ] Both mobile apps share a coherent Liquid Glass Neon system.
- [ ] Scanner UX improves visually without changing validation behavior.
- [ ] Mobile screens avoid text clipping and layout overflow on small devices.

---

## 11. Phase I - GitHub Workflows Rewritten But Disabled

### Files

- Modify: `.github/workflows/api.yml`
- Modify: `.github/workflows/web.yml`
- Modify: `.github/workflows/mobile-user.yml`
- Modify: `.github/workflows/mobile-manager.yml`
- Modify: `.github/workflows/security.yml`
- Modify: `.github/workflows/deploy.yml`
- Modify/delete after cutover: `.github/workflows/backoffice.yml`

### Rules

- [ ] Rework workflows to match the new architecture.
- [ ] Leave workflows disabled by default.
- [ ] Preferred trigger:

```yaml
on:
  workflow_dispatch:
```

- [ ] Use `on: []` only for workflows that must be impossible to run until re-enabled.
- [ ] Remove automatic `push` and `pull_request` triggers while disabled.
- [ ] Do not delete useful job definitions just to disable them.

### Web workflow

- [ ] Replace separate web/backoffice CI with one unified web workflow.
- [ ] Include jobs for:
  - install
  - lint web
  - typecheck web
  - test web
  - Playwright web public/dashboard/backoffice
- [ ] Do not run `web:build` locally in the implementation session. A disabled workflow may contain a future build job, but it must not auto-run.

### Deploy workflow

- [ ] Remove the independent backoffice image path after cutover.
- [ ] Keep deploy workflow disabled.
- [ ] Future deploy should publish:
  - API image
  - unified web image
  - mobile release jobs only when intentionally enabled
- [ ] Remove `BACKOFFICE_URL` from new deployment assumptions after final cutover.

### Acceptance

- [ ] No workflow runs automatically on push or PR.
- [ ] Workflow files document the future intended CI shape.
- [ ] Backoffice CI is absorbed into unified web CI after deletion.

---

## 12. Phase J - Infra Cutover And Backoffice Deletion

Only start this phase after `/backoffice/*` shadow parity passes.

### Files/directories

- Delete after parity: `apps/backoffice/`
- Modify: `package.json`
- Modify: `pnpm-workspace.yaml` if it explicitly references backoffice
- Modify: `nx.json` or project graph config if needed
- Modify: `playwright.config.ts`
- Delete/merge: `apps/backoffice/playwright.config.ts`
- Delete: `infrastructure/docker/Dockerfiles/backoffice.Dockerfile`
- Modify: `infrastructure/docker/docker-compose.local-prod.yml`
- Modify: `infrastructure/docker/docker-compose.nas.yml`
- Modify: `infrastructure/docker/Caddyfile.nas`
- Modify: `infrastructure/k8s/kustomization.yaml`
- Delete: `infrastructure/k8s/services/backoffice-service.yaml`
- Modify: `infrastructure/k8s/ingress/ingress.yaml`
- Modify: `infrastructure/k8s/network-policy.yaml`
- Modify: `infrastructure/k8s/monitoring/**`
- Modify: `infrastructure/scripts/smoke-test.sh`
- Modify: `infrastructure/scripts/rollback.sh`
- Modify: Terraform environment files that reference backoffice URLs/log groups.

### Steps

- [ ] Remove old `backoffice` Nx project references.
- [ ] Remove root scripts that run `backoffice:dev`, `backoffice:e2e`, or `backoffice:build`.
- [ ] Replace E2E coverage with web `/backoffice/*` tests.
- [ ] Remove independent backoffice container/service/deployment/ingress.
- [ ] Route admin access through the unified web service.
- [ ] Remove `BACKOFFICE_URL` from smoke tests and deployment env where it no longer applies.
- [ ] Preserve historical docs only where explicitly labelled as historical.

### Acceptance

- [ ] No tracked code path imports from `apps/backoffice`.
- [ ] No runtime/deploy config expects a separate backoffice service.
- [ ] `/backoffice/*` is served by `apps/web`.

---

## 13. Phase K - Documentation, Diagrams, Manuals

### Files

- Modify: `CONTEXT.md`
- Modify: `ROADMAP.md`
- Modify: `STACK.md`
- Modify: `AGENTS.md`
- Modify: `CLAUDE.md`
- Modify: `docs/ARCHITECTURE.md`
- Modify: `docs/ARCHITECTURE_DIAGRAMS.md`
- Modify: `docs/DEPLOYMENT.md`
- Modify: `docs/NAS_DEPLOYMENT.md`
- Modify: `docs/SETUP.md`
- Modify: `docs/Manual_Tecnico.md`
- Modify: `docs/Manual_Usuario.md`
- Modify: `docs/TFG.md` if present
- Modify: `docs/TECHNICAL_REPORT.md` if present
- Modify: `docs/api/graphql.md`
- Modify: infra docs under `infrastructure/docs/**`

### Required content changes

- [ ] State that ZENY now has:
  - API
  - unified web app
  - mobile-user
  - mobile-manager
- [ ] Remove claims that backoffice is a separate app or separate URL.
- [ ] Document `/backoffice/*` as the admin route namespace.
- [ ] Document Next Proxy instead of Next Middleware for web request interception.
- [ ] Document Tailwind v4 and Liquid Glass Neon design tokens.
- [ ] Update architecture diagrams:
  - public/user/manager/admin web surfaces collapse into `apps/web`
  - backoffice service/container removed after cutover
  - mobile apps still consume API directly
- [ ] Update `AGENTS.md` and `CLAUDE.md` identically:
  - repo map
  - commands
  - service URLs
  - current focus
  - workflow status
  - no standalone backoffice instructions

### Acceptance

- [ ] Docs do not contradict the unified architecture.
- [ ] Diagrams match deploy/runtime reality.
- [ ] `AGENTS.md` and `CLAUDE.md` are byte-for-byte equivalent in meaningful content.

---

## 14. Verification Matrix

### Local commands allowed

Use these as focused verification. Do not run local builds.

```bash
pnpm exec nx affected --target=lint
pnpm exec nx affected --target=typecheck
pnpm exec nx affected --target=test
pnpm exec playwright test
```

Backend checks, only if backend-facing contracts changed:

```bash
bash run_in_api.sh mix compile --warnings-as-errors
bash run_in_api.sh mix credo --strict
bash run_in_api.sh mix test.fast
```

### Web acceptance scenarios

- [ ] Anonymous user can browse public home/events/event detail.
- [ ] Anonymous `/backoffice/dashboard` redirects to `/login?next=/backoffice/dashboard`.
- [ ] SUPERADMIN login redirects to `/backoffice/dashboard`.
- [ ] SUPPORT can access `/backoffice/*`.
- [ ] USER cannot access `/backoffice/*`.
- [ ] COMPANY_ADMIN/MANAGER can access manager dashboard but not backoffice.
- [ ] Admin users list loads, searches, paginates, and avoids duplicate edge keys.
- [ ] Admin companies list/detail works.
- [ ] Admin events list/detail works.
- [ ] Audit logs filters work.
- [ ] Logout clears session and returns user to public/auth flow.

### Visual acceptance scenarios

- [ ] Test widths: 375, 390, 768, 1024, 1280, 1440.
- [ ] Header and admin nav are usable on mobile.
- [ ] Tables become readable mobile layouts.
- [ ] Liquid Glass surfaces remain readable.
- [ ] Fallback styles work when `backdrop-filter` is unavailable.
- [ ] No hydration errors, console errors, duplicate key warnings, or unhandled promise rejections.

### Mobile acceptance scenarios

- [ ] `mobile-user` auth works.
- [ ] `mobile-user` discovery/search works.
- [ ] `mobile-user` purchase flow still uses the existing GraphQL/Stripe contract.
- [ ] `mobile-user` ticket QR detail remains functional.
- [ ] `mobile-manager` auth works.
- [ ] `mobile-manager` scanner activation works.
- [ ] `mobile-manager` scan screen preserves online/offline validation behavior.
- [ ] Offline scanner state and pending sync state remain clear and visible.

---

## 15. Cutover Checklist

- [ ] `/backoffice/*` passes parity against old `apps/backoffice`.
- [ ] Web auth/session is unified and stable.
- [ ] Proxy migration is complete.
- [ ] Tailwind v4 migration is complete.
- [ ] Liquid Glass Neon tokens are in place.
- [ ] Mobile apps use `@zeny/mobile-ui` and pass focused checks.
- [ ] Workflows are rewritten and disabled.
- [ ] Docs and diagrams are updated.
- [ ] Only now delete `apps/backoffice`.
- [ ] After deletion, run focused lint/typecheck/test/e2e checks again.

---

## 16. Known Risks And Guardrails

- [ ] Risk: route group confusion. Guardrail: always include the real `backoffice` path segment under the route group.
- [ ] Risk: auth regression. Guardrail: keep backend role checks authoritative and test role redirects.
- [ ] Risk: over-blurred Liquid Glass hurting readability/performance. Guardrail: use fallbacks, reduce blur on dense screens, and inspect mobile screenshots.
- [ ] Risk: accidental CI activation. Guardrail: workflows must not include automatic `push` or `pull_request` triggers until Johnny asks.
- [ ] Risk: deleting backoffice too early. Guardrail: delete only after parity checklist passes.
- [ ] Risk: scanner behavioral regression. Guardrail: redesign scanner UI without changing crypto, cache, sync, or validation semantics.

---

## 17. Final Definition Of Done

- [ ] `apps/web` serves public, auth, dashboard, manager, and `/backoffice/*`.
- [ ] `apps/backoffice` is removed after verified parity.
- [ ] Tailwind v4 is active in the unified web app.
- [ ] Next Proxy replaces Middleware.
- [ ] GitHub workflows are rewritten but disabled.
- [ ] Web and mobile share the Liquid Glass Neon design language.
- [ ] Shared packages reduce duplication without mixing business responsibilities.
- [ ] Documentation, Kiro specs, roadmap, context, architecture diagrams, and manuals all describe the same final system.
- [ ] No local builds were run during implementation unless Johnny explicitly overrode the rule.