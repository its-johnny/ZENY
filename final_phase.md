# ZENY Unified Platform — Final Handover & Execution Guide

This document provides the complete context, architectural background, completed achievements, and exact step-by-step instructions for the next agent to execute the final two phases (**Phase J: Infrastructure Cutover** and **Phase K: Documentation Overhaul**) of the **ZENY Unified Platform Redesign**.

---

## 1. Project Context & Current Architecture

**ZENY** is a SaaS ticketing platform for live events with offline-capable, fraud-resistant validation using cryptographic hash caches and TOTP rotating QR codes.

### Legacy Architecture:
* `apps/api`: Elixir/Phoenix backend (port `4000`)
* `apps/web`: Next.js public marketplace & user dashboard
* `apps/backoffice`: Next.js administrative backoffice (separate server, port `3001`)
* `apps/mobile-user`: Expo React Native consumer app
* `apps/mobile-manager`: Expo React Native scanner/manager app

### Unified Target Architecture (Phases A to I successfully completed):
* **`apps/backoffice` is completely deleted!**
* **Unified Web App (`apps/web`)**: Houses the public marketplace, customer dashboard, and the administrative backoffice under the physical route segment `/backoffice/*` (e.g. `/backoffice/dashboard`, `/backoffice/users`, `/backoffice/companies`, `/backoffice/events`, `/backoffice/audit-logs`).
* **Shared Packages**:
  * `@zeny/auth` (`packages/auth`): Centralizes framework-light role helpers (`isBackofficeRole`, `canAccessBackoffice`), session constants (`zeny_refresh_token`), and post-login route redirection matrices.
  * `@zeny/api-client` (`packages/api-client`): Houses the GraphQL schema, operations, and the unified `createZenyApolloClient` factory with robust, active-flag abort guards.
  * `@zeny/ui` (`packages/ui`): Web UI primitives and Liquid Glass visual containers.
  * `@zeny/mobile-ui` (`packages/mobile-ui`): Expo React Native styling tokens (Deep dark `#0A0A0F`, vivid neon violet, magenta, and cyan) and physical glass components with opaque fallback layers.

---

## 2. Completed Milestones (Phases A to I)

The following phases have been successfully implemented, validated, and committed to the `main` branch with **zero ESLint/typecheck errors**:

1.  **Phase A — Spec and Source of Truth**: Created `.kiro/specs/unified-web-platform-redesign/` and marked legacy backoffice requirements as superseded.
2.  **Phase B — Shared Package Boundaries**: Established `@zeny/auth` and `@zeny/mobile-ui`, and refactored `@zeny/api-client` and `@zeny/ui` to reduce code duplication across the 4 apps.
3.  **Phase C — Tailwind v4 & CSS Theme**: Migrated `apps/web` to Tailwind CSS v4 using a modern, CSS-first config inside `globals.css` with `@theme` blocks, `@source` configurations, and custom `.glass-panel`, `.glass-nav`, `.glass-sheet`, and fractal `.noise-overlay` styles.
4.  **Phase D — Next Proxy Migration**: Replaced Next Middleware with the modern Next 16 Proxy (`apps/web/proxy.ts`), completely protecting `/backoffice/*` segments. Wrote a robust unit test suite (`proxy.test.ts` - 9/9 PASS!).
5.  **Phase E — Unified Auth & Apollo Factory**: Switched to a single `zeny_refresh_token` session cookie, refactored `apps/web/lib/apollo/client.ts` to be a thin wrapper around the `@zeny/api-client` factory, and created `BackofficeAuthGate` to secure all admin layouts.
6.  **Phase F — Shadow Backoffice Migration**: Migrated all admin pages and components into the physical `apps/web/app/(backoffice)/backoffice/` directory, merged ES/EN translations into the web translation catalog, and deleted `apps/backoffice/`.
7.  **Phase G — Web Liquid Glass Redesign**: Transformed all web layouts into an Apple-style Liquid Glass Neon aesthetic (smooth floating glowing backdrops, 1-col mobile to 3-col desktop event discovery grid, bottom tabnav on mobile web, sleek sidebar on desktop web).
8.  **Phase H — Mobile Full Redesign**: Re-modeled the user interface of both `apps/mobile-user` and `apps/mobile-manager` utilizing `@zeny/mobile-ui` primitives, strictly preserving all cryptographically secure TOTP rotating QR and sqlite offline validation scanners.
9.  **Phase I — CI/CD Workflows**: Consolidated `backoffice.yml` into `web.yml` (install, lint, typecheck, tests, and Playwright E2E), removed backoffice Docker publishing tasks from `deploy.yml`, and disabled automatic triggers on push/PR (now `workflow_dispatch` manual-only). Verified with a custom YAML parser.

---

## 3. Pending Phase J: Infrastructure Cutover

Your first task is to clean up remaining configuration references to the legacy `apps/backoffice` and optimize deployment resources.

### Target Files and Exact Changes:

1.  **`package.json` (Root)**:
    *   Remove any scripts referring to `backoffice` (e.g., `"backoffice:dev"`, `"backoffice:build"`, `"backoffice:test"`, `"backoffice:lint"`, `"backoffice:typecheck"`).
2.  **`pnpm-workspace.yaml` & `nx.json`**:
    *   Ensure they no longer contain reference blocks for `apps/backoffice`.
3.  **`infrastructure/docker/`**:
    *   **Delete**: `infrastructure/docker/Dockerfiles/backoffice.Dockerfile`
    *   **Modify `docker-compose.local-prod.yml` & `docker-compose.nas.yml`**:
        *   Delete the `backoffice` service definition block (environment variables, container mappings, volumes).
    *   **Modify `Caddyfile.nas`**:
        *   Remove proxy rules for `backoffice.local` or `backoffice.zeny.app`. Ensure any external admin domain references point directly to the unified web service port.
4.  **`infrastructure/k8s/`**:
    *   **Delete**: `infrastructure/k8s/services/backoffice-service.yaml` (or equivalent manifest).
    *   **Modify `kustomization.yaml`**: Remove references to `backoffice-service.yaml` or related administrative deployment files.
    *   **Modify `ingress/ingress.yaml`**: Ensure any routing rule for `/backoffice/*` or admin-subdomains routes directly to the unified Next.js `web-service`.
    *   **Modify `network-policy.yaml` & monitoring/jaeger specs**: Remove configurations specific to the legacy backoffice container.
5.  **`infrastructure/scripts/`**:
    *   **Modify `smoke-test.sh` & `rollback.sh`**: Remove blocks targeting `BACKOFFICE_URL` or triggering health probes on the old port `3001`.

---

## 4. Pending Phase K: Documentation, Diagrams, and Manuals

Your second task is to rewrite all manuals, setup files, and diagrams to reflect the new consolidated architecture.

### Target Files and Exact Changes:

1.  **`AGENTS.md` & `CLAUDE.md` (CRITICAL)**:
    *   **Rule**: These files must remain byte-for-byte identical!
    *   Update the "Repo Map" to remove `apps/backoffice`.
    *   Update the "Commands" block (remove `backoffice:dev`, etc.).
    *   Update the "Service URLs" to delete `Backoffice: http://localhost:3001`.
    *   Confirm that the active focus is web polished visual verification and mobile deployment.
2.  **`STACK.md`**:
    *   Modify the Frontend stack description: replace references to two Next.js instances with the single unified Next.js App Router (`apps/web`) powered by Tailwind v4.
3.  **Markdown Manuals**:
    *   **Modify**: `docs/ARCHITECTURE.md`, `docs/SETUP.md`, `docs/DEPLOYMENT.md`, `docs/NAS_DEPLOYMENT.md`, `docs/Manual_Tecnico.md`, `docs/Manual_Usuario.md`.
    *   Replace instructions telling users to start `backoffice:dev` or go to `localhost:3001` with instructions directing them to access `/backoffice/*` (admin) and `/dashboard` (managers/companies) on `localhost:3000`.
4.  **Mermaid Diagrams**:
    *   **Modify `docs/ARCHITECTURE_DIAGRAMS.md`**:
        *   Re-draw the system boundaries and flow graphs.
        *   Replace the legacy 4-app flow (public web, backoffice, mobile-user, mobile-manager) with the consolidated 3-app flow.
        *   Show that administrative subdomains and routes (`/backoffice/*`) are processed by `apps/web` under the unified authentication gate, connecting to the central `apps/api` Phoenix backend on port `4000`.

---

## 5. Non-Negotiable Quality Gates & Commands

Before making any commit, you must verify that the monorepo compile state is perfectly green:

*   **TypeScript Validation**:
    ```bash
    pnpm exec nx run-many --target=typecheck
    ```
    (Ensure `@zeny/auth`, `@zeny/api-client`, `@zeny/ui`, `@zeny/mobile-ui`, `apps/web`, `apps/mobile-user`, and `apps/mobile-manager` typecheck with 100% success).
*   **ESLint Code Style Validation**:
    ```bash
    pnpm exec nx run-many --target=lint
    ```
    (Ensure 0 errors and 0 warnings are emitted across the codebase).
*   **GraphQL operations generation**:
    If GraphQL type models or operations are changed, run:
    ```bash
    pnpm exec nx run api-client:codegen
    ```

### Command Execution in WSL:
If you need to verify backend schemas or run Elixir tests, you MUST use the WSL execution script:
```bash
bash run_in_api.sh mix test
```

### Git Commit Guidelines:
*   Use Conventional Commits format (e.g., `chore: clean up infrastructure and update architecture documentation for unified platform`).
*   **NEVER** add `Co-Authored-By` or any AI attribution headers in the commits.
*   Keep commits clean, atomic, and verified.

---

Good luck, agent! You are stepping into a codebase that is fully compiled, typechecked, and visual-redesigned to premium standards. Bring it home!
