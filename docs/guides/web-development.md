# Web Platform Development Guide

**Status**: Phase 6 In Progress (Task 39.5 Complete)

## Overview

ZENY web platform (`apps/web/`) is a Next.js 14+ App Router application for event browsing, ticket purchase, and company manager dashboard.

## Getting Started

### Prerequisites

- Node.js 18+ (pnpm workspaces)
- The monorepo dependencies installed: `pnpm install` from workspace root
- Local API running at `http://localhost:4000` (Phoenix GraphQL)
- Environment variables configured (see [setup.md](./setup.md))

### Commands

```bash
cd apps/web
pnpm run dev             # dev server @ http://localhost:3000
pnpm run build          # production build
pnpm run test           # run tests
pnpm run lint           # lint + type check
pnpm run typecheck      # TypeScript check only
```

## Architecture

### Route Structure

The app uses **route groups** for logical separation:

```
app/
  (public)/           # Unauthenticated routes (event listing, landing)
    page.tsx          # Home page
    events/page.tsx   # Event browsing with search/filters
    events/[id]/      # Event detail page
  
  (auth)/             # Authentication routes (login, register, etc.)
    login/page.tsx    # Login form
    register/page.tsx # Registration form
    forgot-password/  # Password reset flow
  
  (dashboard)/        # Manager dashboard (COMPANY_ADMIN, MANAGER roles)
    dashboard/page.tsx # Dashboard home
  
  (account)/          # User account pages (authenticated)
    profile/page.tsx  # User profile, avatar upload, sessions
    (company)/        # Company management [PENDING: task 39.6]
    (events)/         # Event management [PENDING: task 39.7]
```

### Data Flow

```
GraphQL Query/Mutation
    ↓
Apollo Client (@zeny/api-client)
    ↓
Hook (useQuery/useMutation)
    ↓
Component (with 'use client')
    ↓
@zeny/ui components
    ↓
Rendered page
```

### Key Dependencies

| Package | Purpose |
|---------|---------|
| **Next.js 14+** | Framework, App Router, SSR |
| **@apollo/client** | GraphQL client, caching |
| **@zeny/api-client** | Generated GraphQL operations + Apollo instance |
| **@zeny/ui** | shadcn/ui React components |
| **@zeny/types** | Shared TypeScript interfaces |
| **@zeny/config** | ESLint, Prettier, TypeScript configs |
| **react-hook-form** | Form state management |
| **zod** | Schema validation |
| **Zustand** | Client-side UI state [to be added] |

## Component Patterns

### Server vs Client Components

- **Server Components (default)**: For pages and layouts that don't need interactivity
- **Client Components (`'use client'`)**: Forms, event handlers, browser APIs, hooks

```typescript
// Server Component — no 'use client'
export default function Page() {
  return <div>Static content</div>
}

// Client Component — handles form submission
'use client'
export default function Form() {
  const [submit] = useMutation(...)
  return <form onSubmit={...} />
}
```

### Form Handling

All forms use **react-hook-form** + **zod** for validation:

```typescript
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'

const schema = z.object({
  email: z.string().email(),
})

export function MyForm() {
  const form = useForm({ resolver: zodResolver(schema) })
  return <Form {...form}>{/* fields */}</Form>
}
```

### GraphQL Operations

All GraphQL queries/mutations are defined in `packages/api-client/src/operations/` and exported from `@zeny/api-client`:

```typescript
import { CURRENT_USER_QUERY, useMutation } from '@zeny/api-client'

export function MyComponent() {
  const { data } = useQuery(CURRENT_USER_QUERY)
  const [update] = useMutation(UPDATE_PROFILE_MUTATION)
}
```

## Implementation Status

### Phase 6: Frontend Applications

| Task | Status | Files |
|------|--------|-------|
| 38. Shared packages setup | ✅ Complete | `packages/{ui,types,api-client,config}` |
| 39.1 Next.js scaffold | ✅ Complete | `apps/web/app`, `app/layout.tsx`, route groups |
| 39.2 Auth pages | ✅ Complete | `app/(auth)/{login,register,forgot-password}` |
| 39.3 Apollo Client | ✅ Complete | `lib/apollo/{client,provider}`, auth link + token refresh |
| 39.4 Event browsing | ✅ Complete | `app/(public)/events`, event-card, event-detail, search integration |
| **39.5 Profile pages** | ✅ **Complete** | `app/(account)/profile`, avatar-upload, profile-form, sessions-list |
| 39.6 Company pages | 🚧 In Progress | `app/(account)/(company)` — create, edit, logo upload, invite managers |
| 39.7 Event mgmt pages | ⏳ Pending | `app/(dashboard)` — create, edit, publish/archive events |
| 39.8 Component tests | ⏳ Pending | Unit/integration tests for auth, events, profile forms |

## Common Tasks

### Adding a New Page

1. Create directory under appropriate route group: `app/(group)/feature/page.tsx`
2. Add `'use client'` if the page uses hooks/mutations
3. Import components from `@zeny/ui`
4. Use `useQuery` or `useMutation` for API calls
5. Style with Tailwind classes

### Adding a Form

1. Define Zod schema for validation
2. Use `useForm(zodResolver(schema))`
3. Wire `FormField` components from `@zeny/ui`
4. Use `useMutation` for submission
5. Handle errors and loading states

### Styling

- **Tailwind CSS** for all styling
- **shadcn/ui** component tokens (colors, spacing, etc.)
- Theme variables in `@zeny/ui/lib/tailwind`
- Dark/light/system theme support [configuration pending]

## Environment Variables

Create `.env.local` in `apps/web/`:

```bash
NEXT_PUBLIC_API_URL=http://localhost:4000        # Phoenix API URL
NEXT_PUBLIC_GRAPHQL_ENDPOINT=$NEXT_PUBLIC_API_URL/graphql
```

## Debugging

- **Network tab**: Inspect Apollo Client requests and cache
- **React DevTools**: Component tree and props
- **ESLint**: `pnpm run lint` catches common issues
- **Type errors**: `pnpm run typecheck` shows TypeScript issues

## Next Tasks (39.6 onwards)

- **39.6**: Company creation/management pages (forms, logo upload, manager invitation)
- **39.7**: Event management pages (event creation, editing, publish/archive)
- **39.8**: Component unit tests (forms, cards, listings)
- **40+**: Mobile apps (Expo) and backoffice

See `CLAUDE.md` and `.kiro/specs/core-platform-foundation/tasks.md` for full details.
