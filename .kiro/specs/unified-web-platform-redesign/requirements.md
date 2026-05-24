# Requirements Document: Unified Web Platform & Mobile Redesign

## Introduction

This document defines the high-level business requirements, user stories, and technical acceptance criteria for the unified **ZENY Platform** overhaul. The primary goal is to merge the standalone `apps/backoffice` into the main `apps/web` next-generation application, consolidate authentication, modernize the styling stack to Tailwind CSS v4, migrate Next.js middleware to Next Proxy, and completely redesign all user-facing surfaces (both web and mobile) using a premium **Liquid Glass Neon** design language.

By unifying all frontend web surfaces under a single codebase and routing structure (`apps/web`), we eliminate architectural duplication, streamline deployment, and guarantee a seamless, single-session user experience across the public site, consumer dashboard, manager dashboard, and backoffice.

---

## Glossary

*   **Unified Web App**: The single Next.js 16 App Router web application located at `apps/web` that houses public, customer, manager, and backoffice routes.
*   **Backoffice Namespace**: The physical `/backoffice/*` route segment under `apps/web` reserved exclusively for global administrators (`SUPERADMIN`, `SUPPORT`).
*   **zeny_refresh_token**: The consolidated, highly-secure, httpOnly cookie used for authenticating all web sessions across dashboards and admin views.
*   **Liquid Glass Neon**: The design language characterized by translucent layered surfaces, deep blurs, glossy borders, refractions, and neon accents (violet, magenta, and cyan) on dark backgrounds.
*   **Tailwind CSS v4**: The modernized CSS framework that replaces JSON-like config with a native CSS `@theme` directive, utilizing PostCSS.
*   **Next.js 16 Proxy**: The modern App Router file convention `app/proxy.ts` replacing the legacy `middleware.ts` for clean edge-level requests processing.
*   **mobile-user**: The consumer-facing Expo React Native application (`apps/mobile-user`).
*   **mobile-manager**: The scanning and manager Expo React Native application (`apps/mobile-manager`).
*   @zeny/mobile-ui: The newly introduced shared package hosting Liquid Glass Neon primitives for React Native.
*   @zeny/ui: The shared package hosting Liquid Glass Neon primitives for the Web.

---

## Requirements

### Requirement 1: Unified Web Application & Namespace Consolidation

**User Story:**
As a platform administrator or event manager, I want to access all admin and dashboard tools from the same website domain, so that I don't have to manage multiple links or separate logins.

#### Acceptance Criteria
1. **Consolidation**: The Next.js project at `apps/web` SHALL serve as the single, unified web application for all platform views: public discovery, ticket purchasing, customer dashboards, company management dashboards, and high-level backoffice admin pages.
2. **Namespace Isolation**: All global admin pages (Users, Companies, Events, Audit Logs) MUST reside under the `/backoffice/*` namespace using the physical route segment `app/(backoffice)/backoffice/...`.
3. **Role Gating**:
    *   `SUPERADMIN` and `SUPPORT` roles CAN access all `/backoffice/*` routes.
    *   `COMPANY_ADMIN` and `MANAGER` roles attempting to access `/backoffice/*` SHALL be blocked and gracefully redirected to `/unauthorized` or `/dashboard`.
    *   Standard `USER` accounts attempting to access `/backoffice/*` SHALL be immediately redirected.
4. **Coexistence**: The old `apps/backoffice` SHALL run in parallel as a shadow application during development and verification, and MUST only be deleted after 100% route and feature parity is verified.

---

### Requirement 2: Single Session & Consolidation of Refresh Tokens

**User Story:**
As a premium user who is also a company administrator and a platform operator, I want to log in once on the website and stay logged in across all public, dashboard, and backoffice pages.

#### Acceptance Criteria
1. **Single Cookie**: The entire web platform SHALL use a single, highly-secured HTTP-only, Secure, SameSite=Strict cookie named `zeny_refresh_token` for session persistence.
2. **Elimination of Legacy Cookies**: The legacy cookie `zeny_backoffice_refresh_token` SHALL NOT be used in the unified `apps/web` app. It will only persist in `apps/backoffice` during the shadow migration phase.
3. **Dynamic Role Routing**:
    *   Upon a successful login, the application SHALL parse the user's role and route them accordingly:
        *   `SUPERADMIN` or `SUPPORT` -> `/backoffice/dashboard` (if no previous `next` path exists).
        *   `COMPANY_ADMIN` or `MANAGER` -> `/dashboard`.
        *   `USER` -> `/dashboard` or the event page they were previously browsing.
4. **Cookie Security**: All authentication cookies must be configured with a strict expiration policy (refresh tokens active for 7 days, access tokens active for 15 minutes) and must never be readable by client-side JavaScript.

---

### Requirement 3: Liquid Glass Neon Brand Language

**User Story:**
As a premium live event attendee or manager, I want the web and mobile interfaces to look incredibly state-of-the-art and visually jaw-dropping, so that I feel I am interacting with a top-tier platform.

#### Acceptance Criteria
1. **Visual Style**: Interactive surfaces SHALL implement the "Liquid Glass Neon" language, utilizing:
    *   Translucent backgrounds (`rgba` overlays) with heavy backdrop blurs (`backdrop-filter: blur(16px)`).
    *   Glossy, semi-transparent borders to simulate light refraction on glass edges.
    *   Subtle radial gradients to represent flowing neon liquids underneath panels.
    *   Sharp, high-impact neon accents in violet (`#8B5CF6`), magenta (`#EC4899`), and cyan (`#06B6D4`).
2. **Opaque Fallbacks**:
    *   For old browsers, mobile devices with "Reduce Motion" enabled, or environments that do not support backdrop-filters, the UI MUST degrade gracefully to elegant, opaque, high-contrast dark surfaces (`@supports not (backdrop-filter: blur(1px))`).
3. **Typography & Spacing**: Avoid browser defaults. Inter, Outfit, or similar high-quality fonts must be used. Visual spacing must feel cohesive, airy, yet functional.
4. **Contrast & Readability**: Despite glass styling, all text MUST maintain a minimum contrast ratio of 4.5:1 for normal text and 3:1 for large text to remain fully compliant with WCAG AA guidelines.

---

### Requirement 4: Tailwind CSS v4 Migration with PostCSS

**User Story:**
As a developer, I want to use the latest, high-performance Tailwind CSS v4 compiler, so that builds are lightning fast and styling is declared natively in CSS variables.

#### Acceptance Criteria
1. **Tailwind v4 Setup**: The package `apps/web` SHALL utilize `@import "tailwindcss"` and the `@tailwindcss/postcss` plugin, removing the legacy v3 JS-based configuration (`tailwind.config.js`).
2. **Theme Declaration**: All custom color tokens, glass effects, blurs, and neon values MUST be declared natively inside `apps/web/app/globals.css` using Tailwind v4 custom theme directives (`@theme`).
3. **Source Scanning**: The CSS compiler MUST scan all React files in `apps/web/app/` and sibling package primitives in `packages/ui/src/` using the `@source` directive:
    ```css
    @source "../**/*.{ts,tsx}";
    @source "../../packages/ui/src/**/*.{ts,tsx}";
    ```
4. **Dark Mode Variant**: Dark mode MUST be styled using the modern custom-variant syntax:
    ```css
    @custom-variant dark (&:where(.dark, .dark *));
    ```

---

### Requirement 5: Next.js 16 Proxy Convention

**User Story:**
As a system architect, I want to use the latest Next.js 16 proxy routing structure, so that edge-level request redirection is clean and fully aligned with Next.js 16 conventions.

#### Acceptance Criteria
1. **File Rename**: The legacy `apps/web/middleware.ts` file MUST be replaced with `apps/web/proxy.ts` (Next 16 proxy convention).
2. **Export Proxy Function**: The file `proxy.ts` MUST export a clean `proxy` function matching the signature:
    ```ts
    export function proxy(request: NextRequest) { ... }
    ```
3. **Path Scopes**: The proxy MUST capture `/backoffice` routes, checking for session cookie presence, and securely redirecting unauthenticated traffic to `/login?next=/backoffice/...`.
4. **Avoid Heavy Auth**: The proxy SHALL NOT perform high-cost JWT decoding or role lookups at the edge; it must strictly verify cookie presence and delegate fine-grained role checks to app-level gates and GraphQL resolvers.

---

### Requirement 6: Mobile Apps Full Redesign with `@zeny/mobile-ui`

**User Story:**
As a consumer or event gate supervisor using the mobile app, I want a premium and gorgeous experience that mirrors the web version's modern glass aesthetics.

#### Acceptance Criteria
1. **Brand Parity**: Both `apps/mobile-user` and `apps/mobile-manager` MUST be fully redesigned to adopt the Liquid Glass Neon brand style using `@zeny/mobile-ui` primitives.
2. **Library Boundaries**: Primitives for React Native glassmorphism (glass backgrounds, borders, blur panels) must reside within `packages/mobile-ui`, which utilizes standard React Native `StyleSheet` and `expo-blur`.
3. **Scanner Integrity**: The redesign of the scanning screen in `apps/mobile-manager` MUST improve camera layout and visual feedback (success/error neon glows) WITHOUT changing the cryptographic offline cache parsing, SQLite synchronization, or validation algorithms.
4. **Device Performance**: On mobile devices (particularly Android without hardware acceleration for blurs), `packages/mobile-ui` MUST provide fluid, high-performance opaque fallback surfaces to ensure validation frames do not lag.

---

### Requirement 7: Disabled Yet Rewritten GitHub Workflows

**User Story:**
As an infrastructure engineer, I want our CI/CD workflows to represent the new unified app architecture but remain fully disabled, so that we prevent automatic cloud runs and avoid accidental resource charges.

#### Acceptance Criteria
1. **Workflow Unification**: Legacy separate workflows (e.g. `backoffice.yml`) SHALL be deprecated.
2. **Unified Web Workflow**: The web workflow `.github/workflows/web.yml` MUST be rewritten to lint, typecheck, unit test, and Playwright test the unified `apps/web` project, including the new `/backoffice/*` route namespace.
3. **Absolute Disablement**: All rewritten CI/CD workflows (web, api, mobile-user, mobile-manager, deploy) MUST be disabled by removing push/pull-request triggers and setting the trigger exclusively to manual dispatch:
    ```yaml
    on:
      workflow_dispatch:
    ```
4. **No Automated Deployments**: No code push or PR merge SHALL trigger an automatic build or deploy action.
