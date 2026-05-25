# Tasks Document: Unified Web Platform & Mobile Redesign

This document outlines the step-by-step trackable tasks for the complete unification and visual redesign of the ZENY Platform. It corresponds directly to the phases defined in the main implementation plan [rework_plan.md](file:///c:/Users/sellm/Documents/ZENY/rework_plan.md).

---

## Progress Overview

- [x] **Phase A**: Source Of Truth And Specs <!-- id: phase-a -->
- [x] **Phase B**: Shared Package Boundaries <!-- id: phase-b -->
- [x] **Phase C**: Tailwind v4 And Liquid Glass Tokens <!-- id: phase-c -->
- [x] **Phase D**: Next Middleware To Proxy Migration <!-- id: phase-d -->
- [x] **Phase E**: Unified Auth And Session Flow <!-- id: phase-e -->
- [x] **Phase F**: Shadow Backoffice Migration Into Web <!-- id: phase-f -->
- [x] **Phase G**: Web Liquid Glass Redesign <!-- id: phase-g -->
- [x] **Phase H**: Mobile Full Redesign <!-- id: phase-h -->
- [x] **Phase I**: GitHub Workflows Rewritten But Disabled <!-- id: phase-i -->
- [x] **Phase J**: Infra Cutover And Backoffice Deletion <!-- id: phase-j -->
- [x] **Phase K**: Documentation, Diagrams, Manuals <!-- id: phase-k -->

---

## Detailed Task Breakdown

### Phase A: Source Of Truth And Specs
- [x] Create spec directory `.kiro/specs/unified-web-platform-redesign/`
- [x] Create new `requirements.md` specifying acceptance criteria for unified web and redesigned mobile
- [x] Create new `design.md` documenting architecture, route structures, and CSS variable system
- [x] Create new `tasks.md` with full trackable checkbox tasks mapping
- [x] Mark `.kiro/specs/backoffice-admin-panel/*` files as SUPERSEDED by this specification
- [x] Update `.kiro/specs/mobile-apps-rewrite/*` files to integrate `@zeny/mobile-ui` and Liquid Glass Neon specs
- [x] Inspect git status and commit spec changes under `docs: initialize kiro specs for unified web redesign`

### Phase B: Shared Package Boundaries
- [x] **Setup `@zeny/auth` lightweight boundary**
  - Create package files: `packages/auth/package.json`, `project.json`, `tsconfig.json`
  - Implement role checkers (`isBackofficeRole`, `canAccessBackoffice`) and redirect resolver helpers in `src/roles.ts` and `src/redirects.ts`
  - Ensure zero React or DOM dependencies for complete Node/Expo safety
- [x] **Consolidate `@zeny/api-client`**
  - Implement `createZenyApolloClient` supporting token refresh links and cache policies in `packages/api-client/src/create-zeny-apollo-client.ts`
  - Update `admin.ts` operations and link the operations cleanly in `packages/api-client/src/index.ts`
- [x] **Modernize `@zeny/ui`**
  - Add Liquid Glass primitives: `GlassPanel`, `GlassNav`, `GlassModalSurface`, and common utility tokens
- [x] **Establish `@zeny/mobile-ui`**
  - Create Expo/RN wrapper primitives in `packages/mobile-ui/src/index.ts` supporting opaque fallback designs

### Phase C: Tailwind v4 And Liquid Glass Tokens
- [x] Migrate `apps/web` package to `tailwindcss@^4` and `@tailwindcss/postcss`
- [x] Replace standard Tailwind imports with `@import "tailwindcss"` in `apps/web/app/globals.css`
- [x] Set up visual custom theme options (`@theme`) mapping brand colors, glows, and backdrop blurs
- [x] Add explicit code search targets (`@source`) referencing both the web app folder and sibling package primitives
- [x] Verify that dark variants use the correct custom media selectors (`@custom-variant`)

### Phase D: Next Middleware To Proxy Migration
- [x] Rename `apps/web/middleware.ts` to `apps/web/proxy.ts`
- [x] Rename the core interceptor function to `export function proxy(request: NextRequest) { ... }`
- [x] Add `/backoffice` prefix matching rules to block anonymous administrative entries at the edge
- [x] Write integration regression tests verifying that unauthenticated redirects correctly preserve `?next=` query parameters

### Phase E: Unified Auth And Session Flow
- [x] Rework login and registration screens under `apps/web/app/(auth)/`
- [x] Consolidate token parsing to read only the unified `zeny_refresh_token` cookie
- [x] Implement conditional client redirection routes: admins go to `/backoffice/dashboard`, other users route to `/dashboard`
- [x] Build the `BackofficeAuthGate` guard wrapper component to prevent rendering of unauthorized dashboards

### Phase F: Shadow Backoffice Migration Into Web
- [x] Create route files under `apps/web/app/(backoffice)/backoffice/` matching users, companies, events, and audit logs
- [x] Migrate component elements and replace deprecated backend client imports with `@zeny/api-client` typed hooks
- [x] Merge backoffice-specific translation files (`en.json`, `es.json`) into the unified web translation scopes without overwriting legacy values
- [x] Confirm that the legacy standalone admin project runs properly in parallel before final deletion

### Phase G: Web Liquid Glass Redesign
- [x] Revamp public discovery homepage, event details, and dashboard landing pages using Liquid Glass specs
- [x] Add sticky bottom navigation elements and drawer menus for perfect responsive layouts at 375px through 1440px widths
- [x] Redesign user ticket cards, purchase sheets, and billing elements to use the new premium accents and glass shapes

### Phase H: Mobile Full Redesign
- [x] Redesign consumer Expo app layouts (`apps/mobile-user`) to import Liquid Glass visual elements from `@zeny/mobile-ui`
- [x] Completely overhaul manager/scanner Expo layouts (`apps/mobile-manager`) ensuring optimized screen utilization for scanners
- [x] Retain existing cryptographic QR/TOTP validations, offline database lookups, and synchronization protocols without changes

### Phase I: GitHub Workflows Rewritten But Disabled
- [x] Combine independent CI files into a single unified `web.yml` capturing lint, typecheck, unit, and Playwright suites
- [x] Restructure all GitHub actions (`api.yml`, `web.yml`, `mobile-user.yml`, `mobile-manager.yml`, `deploy.yml`) to disable push/PR triggers
- [x] Enforce the manual dispatch convention (`on: [workflow_dispatch]`) exclusively

### Phase J: Infra Cutover And Backoffice Deletion
- [x] Verify that the shadow `/backoffice/*` namespace achieves 100% feature and aesthetic parity against the legacy standalone admin surface
- [x] Safely delete the legacy standalone admin folder and legacy docker/deployment scripts
- [x] Remove independent backoffice references from root dependencies, project lists, local scripts, and ingress routing rules

### Phase K: Documentation, Diagrams, Manuals
- [x] Revise system handbooks, technical papers, architecture sheets, and manuals to reflect the unified structure
- [x] Ensure that `AGENTS.md` and `CLAUDE.md` match completely and remain strictly under 200 lines each
- [x] Update `CONTEXT.md`, `ROADMAP.md`, and `STACK.md` files
