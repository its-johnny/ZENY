# Design Document: Unified Web Platform & Mobile Redesign

## High-Level System Component Diagram

The following diagram illustrates the unified structure after the consolidation. The standalone backoffice has been merged entirely into `apps/web`, and shared visual logic has been modularized into packages.

```mermaid
graph TB
    subgraph Browser & Mobile Client
        W[apps/web<br/>Next.js 16 App Router]
        MU[apps/mobile-user<br/>Expo Consumer App]
        MM[apps/mobile-manager<br/>Expo Scanner App]
    end

    subgraph Shared Monorepo Packages
        AUTH[@zeny/auth<br/>Role Guards & Session constants]
        AC[@zeny/api-client<br/>Apollo Factory & Codegen Operations]
        UI[@zeny/ui<br/>Web Liquid Glass Primitives]
        MUI[@zeny/mobile-ui<br/>Expo Liquid Glass Primitives]
        TOTP[@zeny/totp<br/>Scanner Crypto Helpers]
        TYPES[@zeny/types<br/>Shared Domain Types]
    end

    subgraph Backend Services
        API[apps/api<br/>Elixir Phoenix API]
        GQL[Absinthe GraphQL]
        WS[Phoenix Channels]
        DB[(PostgreSQL)]
        RED[(Redis - Session Cache)]
        MEI[(Meilisearch)]
    end

    %% Web App Dependencies
    W -->|Imports UI & Layout| UI
    W -->|Imports GraphQL operations| AC
    W -->|Imports Role Checks| AUTH
    W -->|Imports Domain Types| TYPES

    %% Mobile Apps Dependencies
    MU -->|Imports UI| MUI
    MU -->|GraphQL client| AC
    MU -->|Role Checks| AUTH
    MU -->|Domain Types| TYPES

    MM -->|Imports UI| MUI
    MM -->|GraphQL client| AC
    MM -->|Offline verification| TOTP
    MM -->|Role Checks| AUTH
    MM -->|Domain Types| TYPES

    %% Connections to Backend
    AC -->|GraphQL HTTP API| GQL
    MM -->|Phoenix Channels WS| WS
    GQL --> DB
    GQL --> RED
    GQL --> MEI
```

---

## Route Map (`apps/web`)

To maintain clean path segmentation while enabling role-based layout groups, the Next.js `app` router directory is organized as follows. Notice the physical `backoffice` segment under the `(backoffice)` route group to map paths directly to `/backoffice/*`.

```text
apps/web/app/
├── layout.tsx                     # Global Root Layout (Tailwind Import, HTML Shell)
├── (public)/                      # Public Route Group (no layout sidebar)
│   ├── page.tsx                   # Public Homepage (Event Discovery)
│   ├── events/page.tsx            # Event Search Grid
│   └── events/[id]/page.tsx       # Event Details & Ticket Selection
├── (auth)/                        # Authentication Flow Group
│   ├── login/page.tsx             # Login Screen (Credentials + OAuth triggers)
│   └── register/page.tsx          # Registration Screen
├── (dashboard)/                   # Logged-in Customer Group
│   ├── layout.tsx                 # Dashboard Layout (includes Customer Sidebar)
│   ├── dashboard/page.tsx         # Customer Dashboard
│   ├── tickets/page.tsx           # Purchased Tickets List
│   └── orders/page.tsx            # Order History List
├── (account)/                     # User Preferences Group
│   └── profile/page.tsx           # Profile Settings (Theme switcher, Locale switcher)
└── (backoffice)/                  # Global Admin Group
    └── backoffice/                # Physical Namespace (forces /backoffice/* url path)
        ├── layout.tsx             # Admin Shell (Backoffice sidebar, Auth Gate)
        ├── dashboard/page.tsx     # Admin Stats & System Health Dashboard
        ├── users/page.tsx         # User Directory Table
        ├── users/[id]/page.tsx    # User Profile Inspection & Role Manager
        ├── companies/page.tsx     # Corporate Accounts Table
        ├── companies/[id]/page.tsx# Company Detail & Venue / Manager setup
        ├── events/page.tsx        # Event Operations Center
        ├── events/[id]/page.tsx   # Event Details, Tiers, & Scanner tokens
        ├── audit-logs/page.tsx    # Platform Immutable Log Stream
        └── unauthorized/page.tsx  # Graceful Permission Gating Page
```

---

## Session Cookie & GraphQL Header Strategy

Consolidating authentication simplifies token validation and ensures single-sign-on (SSO) behavior.

### Authenticated Handshake Flow

```mermaid
sequenceDiagram
    participant B as Browser
    participant P as Next Proxy (proxy.ts)
    participant AC as Apollo Client (packages/api-client)
    participant API as Phoenix API (/graphql)

    B->>P: GET /backoffice/dashboard (Checks cookies)
    alt No zeny_refresh_token
        P-->>B: Redirect to /login?next=/backoffice/dashboard
    end
    P-->>B: Render app shell
    Note over B, AC: Client hydra-hydration
    AC->>API: Mutation: refreshToken (reads secure httpOnly cookie)
    API-->>AC: Returns new short-lived accessToken (JWT)
    AC->>AC: Store accessToken in memory
    B->>AC: Trigger GraphQL Query (e.g. users list)
    AC->>API: POST /graphql (Header: Authorization: Bearer <accessToken>)
    API-->>B: Data Payload
```

### Key Security Decisions:
1. **Cookie Attributes**: The token `zeny_refresh_token` MUST be marked as `httpOnly: true`, `secure: true`, `sameSite: "strict"`, and scoped strictly to `/` to protect against Cross-Site Scripting (XSS) and Cross-Site Request Forgery (CSRF).
2. **Access Token Lifespan**: Stored in client memory only, with a strict 15-minute expiration.
3. **No Legacy Reuse**: The previous `zeny_backoffice_refresh_token` is declared deprecated; new routes will fail if they require it.

---

## Shared Package Boundaries

To enforce clean DRY (Don't Repeat Yourself) guidelines, the monorepos package structure separates business, auth, data, and visual boundaries.

### 1. `@zeny/auth` (Framework-Light Session Helper)
*   **Role**: Contains stable role hierarchies, gatekeepers, and route mapping constants.
*   **Imports**: Strict dependency rules — must NEVER import React components or UI libraries to maintain compatibility with both Node.js (Next.js middleware/SSR) and React Native.
*   **Key Exports**:
    *   `canAccessBackoffice(user: User): boolean` (requires `SUPERADMIN` or `SUPPORT`)
    *   `canAccessManagerDashboard(user: User): boolean` (requires `COMPANY_ADMIN` or `MANAGER`)
    *   `isBackofficeRole(role: Role): boolean`
    *   `resolveSafePostLoginPath(user: User, nextPath?: string): string`

### 2. `@zeny/api-client` (Authoritative Data client)
*   **Role**: Serves as the single source of truth for GraphQL operations and caching logic.
*   **Mandatory Rule**: No inline GraphQL strings (`gql` template literals) are allowed inside application-specific visual components. All queries and mutations must live in this package and generate typed hooks.
*   **Key Exports**:
    *   `createZenyApolloClient(config)`: Apollo client factory supporting silent refresh interceptors.
    *   `ADMIN_EVENTS_QUERY`, `ADMIN_USERS_QUERY`, `VERIFY_SCAN_MUTATION`, etc.
    *   Cache policies (e.g., cursor pagination adapters).

### 3. `@zeny/ui` (Web-Only Visual System)
*   **Role**: Houses isolated design system components built on the Liquid Glass Neon specs.
*   **Component Set**:
    *   `GlassPanel`: A translucent card frame with blur and gradient border capabilities.
    *   `GlassNav`: Floating glass header elements.
    *   `GlassModalSurface`: Glossy overlay containers.
    *   Common primitives: `Badge`, `Skeleton`, `StatCard`, `DataTableShell`, `Button`.
*   **Restriction**: Absolutely no business logic, no Apollo hooks, and no route pushes inside this package.

### 4. `@zeny/mobile-ui` (React Native Visual System)
*   **Role**: Transports the Liquid Glass Neon styling guidelines into React Native.
*   **Style Engine**: Utilizes `expo-blur` and React Native native `StyleSheet` with precise dark palette configurations.
*   **Android/Performance Fallbacks**: Contains deterministic checks to swap backdrop filters with lightweight, high-contrast semi-transparent solid surfaces on devices that indicate low performance or when user preferences request reduced motion.

---

## CSS Token System (Liquid Glass Neon)

Tailwind CSS v4 replaces old JSON configuration files with native CSS properties. All variables are declared inside `apps/web/app/globals.css`.

### CSS Variables Declarations
```css
@import "tailwindcss";

@theme {
  --color-bg-deep: #09090b;
  --color-bg-elevated: #18181b;
  
  /* Liquid Glass Core */
  --color-glass-bg: rgba(24, 24, 27, 0.55);
  --color-glass-border: rgba(255, 255, 255, 0.08);
  --color-glass-highlight: rgba(255, 255, 255, 0.03);
  
  /* Brand Neon Accents */
  --color-neon-violet: #8b5cf6;
  --color-neon-magenta: #ec4899;
  --color-neon-cyan: #06b6d4;
  
  /* Utility Glows */
  --glow-glow-strength: 0px 0px 20px rgba(139, 92, 246, 0.25);
  --blur-glass-strength: 16px;
}

/* Glassmorphism Classes */
.glass-panel {
  background: var(--color-glass-bg);
  border: 1px solid var(--color-glass-border);
  backdrop-filter: blur(var(--blur-glass-strength));
  box-shadow: inset 0 1px 1px var(--color-glass-highlight);
}

.glass-nav {
  background: rgba(9, 9, 11, 0.65);
  border-bottom: 1px solid var(--color-glass-border);
  backdrop-filter: blur(20px);
}

.neon-focus:focus-visible {
  outline: 2px solid var(--color-neon-violet);
  box-shadow: 0 0 12px var(--color-neon-violet);
}

/* Graceful degradation fallback style */
@supports not (backdrop-filter: blur(1px)) {
  .glass-panel {
    background: #141416;
    border: 1px solid #27272a;
  }
  .glass-nav {
    background: #09090b;
    border-bottom: 1px solid #27272a;
  }
}
```

---

## Deployment & Rollback Protocols (Shadow Migration Strategy)

To ensure zero downtime and absolute service reliability, the transition follows a **Shadow Deployment & Rollback** lifecycle.

```mermaid
graph TD
    S0[Phase 1: Dual Infrastructure Running] --> S1[Phase 2: DNS Routing to apps/web]
    S1 --> S2{Parity Verification passes?}
    S2 -->|No: Rollback| R1[DNS instantly routed back to apps/backoffice]
    S2 -->|Yes: Cutover| S3[Phase 3: Disable apps/backoffice Container]
    S3 --> S4[Phase 4: Delete apps/backoffice Codebase]
```

### 1. Dual Deployment Setup
*   **Main web container (`apps/web`)** compiles with the new `/backoffice/*` shadow routes.
*   **Legacy backoffice container (`apps/backoffice`)** remains fully active, running on port 3001 (DNS: `backoffice.zeny.es`).
*   Database tables, audit logging triggers, and GraphQL resolvers remain common to both applications.

### 2. Parity Verification Process
A strict matrix of Playwright end-to-end integration scripts checks the exact behavior of both sites under simulated admin loads:
*   Verify unauthenticated redirects to `/login` are correct on both environments.
*   Check that searching, filtering, and role mutations return identical states.
*   Validate bulk exports and data updates.

### 3. Rapid Rollback Protocol
*   If major performance regressions, memory leaks, or critical session-jacking security issues occur under the unified `/backoffice/*` routes, a fast-fallback script is initiated.
*   **Infrastructure Rollback**: Execute Terraform/DNS scripts to redirect DNS records of `backoffice.zeny.es` away from `apps/web` app routing rules back to the isolated `apps/backoffice` service container.
*   **Rollback Thresholds**: Max rollback propagation target < 60 seconds globally.

### 4. Final Cutover & Deletion
*   Only when the new `/backoffice/*` routes run error-free for a continuous shadow monitoring period of 7 days:
    1. Terminate the docker container / server group running `apps/backoffice`.
    2. Revoke and delete infrastructure configurations associated with the standalone backoffice service.
    3. Run `git rm -rf apps/backoffice` to clean up the workspace directories.
    4. Remove standalone build hooks and Nx commands.
