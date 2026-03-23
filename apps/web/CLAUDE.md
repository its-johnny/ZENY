# apps/web — Next.js Web Platform

Next.js 14+ App Router web platform for ZENY (zeny.es). Event browsing, ticket purchase, and company manager dashboard.

## Purpose within ZENY

- Consumer-facing: event discovery, ticket purchase, user account
- Manager-facing: event/venue management dashboard, analytics
- Backoffice: superadmin and support tooling (approach TBD — separate app vs route group)

## Status

Not yet scaffolded. Phase 5 in `tasks.md` covers the initial scaffold and auth UI. Read `CONTEXT.md` for current state before starting any work here.

## Planned Structure (from design.md)

```
app/
  (public)/          Event browsing, landing pages (unauthenticated)
  (auth)/            Login, register, OAuth callback, 2FA
  (dashboard)/       Manager dashboard (requires COMPANY_ADMIN or MANAGER role)
  (account)/         User profile, orders, tickets
components/
  ui/                Re-exports from packages/ui
  features/          Feature-specific components
lib/
  api/               GraphQL client (from packages/api-client)
  auth/              Session helpers, token management
  store/             Zustand state management
```

## Key Dependencies

| Dep | Purpose |
|-----|---------|
| Next.js 14+ App Router | Routing, SSR, RSC |
| TanStack Query | Server state, caching, background refetch |
| Zustand | Client-side UI state |
| shadcn/ui (packages/ui) | Component library |
| Tailwind CSS | Styling |
| packages/api-client | GraphQL client + generated types |
| packages/types | Shared TypeScript types |

## Commands

```bash
npm exec nx run web:dev        # dev server (http://localhost:3000)
npm exec nx run web:build
npm exec nx run web:lint
npm exec nx run web:typecheck
```

## Context Management

### Delegation Rules

- Trigger: task requires reading 3+ files → spawn subagent
- Trigger: understanding routing structure, page hierarchy, or component tree → subagent
- Trigger: tracing data flow from GraphQL query to rendered component → subagent

### Subagent Contract

- Return concise structured summary only: **Finding** + **Relevant files** + **Recommendation**
- Never return raw file contents to the main session
- No findings → return single line: "No relevant findings."

### Decision Guide

```
Task type                              → Where to run
───────────────────────────────────────────────────────
Editing 1–2 already-known files        → Main session
Understanding page/route structure     → Subagent
Tracing a data-fetch to render path    → Subagent
Reading component trees                → Subagent
Writing components, hooks, actions     → Main session (post-summary)
```

## Conventions

- App Router only — no Pages Router
- Server Components by default; use `"use client"` only when needed (event handlers, browser APIs, hooks)
- All API calls go through `packages/api-client` — never write raw GraphQL in this app
- Auth: session management via JWT stored in httpOnly cookies
- GraphQL schema rules: `.kiro/steering/graphql-schema-rules.md`
