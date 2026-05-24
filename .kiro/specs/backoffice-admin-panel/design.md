# Design Document: Backoffice Admin Panel

> [!WARNING]
> **SUPERSEDED SPECIFICATION**
> This specification has been **SUPERSEDED** by the unified web platform spec: [unified-web-platform-redesign/design.md](file:///c:/Users/sellm/Documents/ZENY/.kiro/specs/unified-web-platform-redesign/design.md).
> The standalone `apps/backoffice` is being merged into `apps/web` under the `/backoffice/*` namespace. Do not use this document for new implementations.


## Overview

The Backoffice Admin Panel extends the existing `apps/backoffice` Next.js 14+ application into a fully operational administration tool for the ZENY ticketing platform. It builds on the established foundation (authentication, sidebar, basic listings) and adds complete CRUD operations for all platform entities, bulk actions, CSV export, scanner token management, and comprehensive error handling.

The design follows the existing patterns already established in the codebase: Apollo Client with cursor pagination, `next-intl` for i18n, `zustand` for auth state, `@zeny/ui` components, and Tailwind CSS styling with the project's custom color tokens.

### Key Design Decisions

1. **Client-side rendering for admin pages** — All `(admin)` pages use `'use client'` with Apollo `useQuery`/`useMutation` hooks. Server components handle only the layout-level auth guard (cookie check + redirect).
2. **Shared DataTable component** — Extract the repeated table pattern (seen in users/companies pages) into a reusable `DataTable` component with built-in pagination, selection, search, and empty/error states.
3. **Form pattern with react-hook-form + zod** — All create/edit forms use `react-hook-form` with `@hookform/resolvers/zod` for client-side validation, matching the existing dependency set.
4. **GraphQL operations in `@zeny/api-client`** — All new queries/mutations are added to the shared package, not inline in components.
5. **Role-based UI gating** — Use the existing `useAuthStore` to conditionally render/hide actions based on `user.globalRole` (SUPERADMIN vs SUPPORT).
6. **CSV export enhanced with UTF-8 BOM** — Extend the existing `lib/csv-export.ts` to add BOM prefix and 10,000-row limit per RFC 4180.

## Architecture

### High-Level System Diagram

```mermaid
graph TB
    subgraph Browser
        A[Next.js App Router - apps/backoffice]
        B[Apollo Client + InMemoryCache]
        C[Zustand Auth Store]
        D[next-intl i18n]
    end

    subgraph Backend
        E[Phoenix API - localhost:4000]
        F[Absinthe GraphQL]
        G[PostgreSQL]
        H[Redis - Sessions/Cache]
        I[Meilisearch - Search]
    end

    A --> B
    A --> C
    A --> D
    B -->|GraphQL over HTTP| F
    F --> G
    F --> H
    F --> I
    E --> F
```

### Route Structure

```mermaid
graph TD
    Root["/"] --> Auth["(auth)"]
    Root --> Admin["(admin)"]
    Root --> Unauth["/unauthorized"]

    Auth --> Login["/login"]

    Admin --> Dashboard["/dashboard"]
    Admin --> Users["/users"]
    Admin --> UserDetail["/users/[id]"]
    Admin --> UserCreate["/users/create"]
    Admin --> Companies["/companies"]
    Admin --> CompanyDetail["/companies/[id]"]
    Admin --> CompanyCreate["/companies/create"]
    Admin --> Events["/events"]
    Admin --> EventDetail["/events/[id]"]
    Admin --> EventCreate["/events/create"]
    Admin --> AuditLogs["/audit-logs"]
```

### Data Flow

```mermaid
sequenceDiagram
    participant U as Admin Browser
    participant N as Next.js (Client)
    participant A as Apollo Client
    participant G as GraphQL API

    U->>N: Navigate to /users
    N->>A: useQuery(ADMIN_USERS_QUERY)
    A->>G: POST /graphql (Bearer token)
    G-->>A: { users: { edges, pageInfo } }
    A-->>N: data, loading, error
    N-->>U: Render DataTable

    U->>N: Click "Load More"
    N->>A: fetchMore({ after: endCursor })
    A->>G: POST /graphql (next page)
    G-->>A: { users: { edges, pageInfo } }
    A-->>N: Merged data
    N-->>U: Append rows
```

## Components and Interfaces

### Component Hierarchy

```
app/(admin)/layout.tsx          — Server component, cookie auth guard
├── components/admin/sidebar.tsx — Client, navigation + user info
├── app/(admin)/dashboard/page.tsx
├── app/(admin)/users/page.tsx
│   └── components/admin/data-table.tsx
├── app/(admin)/users/[id]/page.tsx
│   └── components/admin/user-detail.tsx
├── app/(admin)/users/create/page.tsx
│   └── components/admin/user-create-form.tsx
├── app/(admin)/companies/page.tsx
├── app/(admin)/companies/[id]/page.tsx
│   └── components/admin/company-detail.tsx
│   └── components/admin/venue-manager.tsx
│   └── components/admin/member-manager.tsx
├── app/(admin)/companies/create/page.tsx
├── app/(admin)/events/page.tsx
├── app/(admin)/events/[id]/page.tsx
│   └── components/admin/event-detail.tsx
│   └── components/admin/ticket-type-manager.tsx
│   └── components/admin/scanner-token-manager.tsx
│   └── components/admin/order-list.tsx
├── app/(admin)/events/create/page.tsx
└── app/(admin)/audit-logs/page.tsx
```

### Shared Components

#### DataTable

A generic, reusable table component that encapsulates the repeated pattern across all listing pages.

```typescript
interface DataTableProps<T> {
  // Data
  data: T[];
  loading: boolean;
  error?: ApolloError;

  // Columns
  columns: ColumnDef<T>[];

  // Pagination
  hasNextPage: boolean;
  onLoadMore: () => void;

  // Selection (optional)
  selectable?: boolean;
  selectedIds?: Set<string>;
  onSelectionChange?: (ids: Set<string>) => void;
  getId?: (item: T) => string;

  // Search (optional)
  searchValue?: string;
  onSearchChange?: (value: string) => void;
  searchPlaceholder?: string;

  // Empty/Error states
  emptyMessage: string;
  onRetry?: () => void;
}

interface ColumnDef<T> {
  key: string;
  header: string;
  render: (item: T) => React.ReactNode;
  sortable?: boolean;
  className?: string;
}
```

#### DetailView

A layout component for entity detail pages with consistent header, tabs, and action patterns.

```typescript
interface DetailViewProps {
  title: string;
  subtitle?: string;
  breadcrumbs: { label: string; href?: string }[];
  actions?: React.ReactNode;
  children: React.ReactNode;
}
```

#### ConfirmDialog

A reusable confirmation dialog for destructive actions.

```typescript
interface ConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: 'default' | 'destructive';
  onConfirm: () => void;
  loading?: boolean;
}
```

#### FormField Patterns

All forms follow this pattern using react-hook-form + zod:

```typescript
// Schema definition
const createUserSchema = z.object({
  email: z.string().email(),
  username: z.string().min(3).max(50),
  password: z.string().min(8).max(72)
    .regex(/[A-Z]/, 'Must contain uppercase')
    .regex(/[a-z]/, 'Must contain lowercase')
    .regex(/\d/, 'Must contain digit'),
});

// Form component pattern
function CreateUserForm() {
  const form = useForm<z.infer<typeof createUserSchema>>({
    resolver: zodResolver(createUserSchema),
  });

  const [createUser, { loading }] = useMutation(REGISTER_MUTATION);

  const onSubmit = async (data: z.infer<typeof createUserSchema>) => {
    // mutation call with error handling
  };

  return (
    <form onSubmit={form.handleSubmit(onSubmit)}>
      {/* FormField components */}
    </form>
  );
}
```

### Notification System

Toast notifications for mutation feedback using a zustand store:

```typescript
interface Toast {
  id: string;
  type: 'success' | 'error' | 'info';
  message: string;
  duration?: number; // default 5000ms
}

interface ToastStore {
  toasts: Toast[];
  addToast: (toast: Omit<Toast, 'id'>) => void;
  removeToast: (id: string) => void;
}
```

### Bulk Actions Architecture

The existing `BulkActionsToolbar` component is extended to support:
- Entity-specific action sets (users: export + assign role; events: export + publish + archive)
- Progress tracking for multi-mutation operations
- Partial failure reporting (success count, failure count, failed identifiers)

```typescript
interface BulkActionResult {
  total: number;
  succeeded: number;
  failed: number;
  failures: { id: string; identifier: string; error: string }[];
}

// Execution pattern
async function executeBulkAction<T>(
  ids: string[],
  action: (id: string) => Promise<T>,
): Promise<BulkActionResult> {
  const results = await Promise.allSettled(ids.map(action));
  // Aggregate results...
}
```

### CSV Export Enhancement

Extend `lib/csv-export.ts`:

```typescript
// Enhanced with UTF-8 BOM and row limit
const CSV_MAX_ROWS = 10_000;
const UTF8_BOM = '\uFEFF';

export function generateCsvExport<T extends Record<string, unknown>>(
  data: T[],
  columns: { key: keyof T; header: string }[],
  entityType: string,
): { content: string; filename: string; truncated: boolean } {
  const truncated = data.length > CSV_MAX_ROWS;
  const rows = truncated ? data.slice(0, CSV_MAX_ROWS) : data;
  const csv = UTF8_BOM + objectsToCsv(rows, columns);
  const date = new Date().toISOString().slice(0, 10);
  const filename = `${entityType}-export-${date}.csv`;
  return { content: csv, filename, truncated };
}
```

### Authentication & Authorization Flow

```mermaid
sequenceDiagram
    participant B as Browser
    participant L as Layout (Server)
    participant AP as AuthProvider (Client)
    participant API as /api/auth/refresh
    participant GQL as GraphQL API

    B->>L: Request /dashboard
    L->>L: Check cookie exists
    alt No cookie
        L-->>B: Redirect /login
    end
    L-->>B: Render shell + AuthProvider

    AP->>AP: Check zustand token
    alt No token in memory
        AP->>API: POST /api/auth/refresh
        API->>GQL: refreshToken mutation
        GQL-->>API: { accessToken, user }
        API-->>AP: { accessToken, user }
        AP->>AP: Verify role (SUPERADMIN|SUPPORT)
        alt Invalid role
            AP-->>B: Redirect /unauthorized
        end
        AP->>AP: setAuth(token, user)
    end
```

### Role-Based UI Gating

```typescript
// Hook for role-based rendering
function useIsSuperAdmin(): boolean {
  const user = useAuthStore((s) => s.user);
  return user?.globalRole === 'SUPERADMIN';
}

// Usage in components
function UserActions({ userId }: { userId: string }) {
  const isSuperAdmin = useIsSuperAdmin();

  if (!isSuperAdmin) return null; // SUPPORT sees read-only

  return (
    <div>
      <RoleSelector userId={userId} />
      <DeleteButton userId={userId} />
    </div>
  );
}
```

### Debounced Search Pattern

All search inputs use a 300ms debounce before triggering the GraphQL query:

```typescript
function useDebounce<T>(value: T, delay: number = 300): T {
  const [debouncedValue, setDebouncedValue] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedValue(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);

  return debouncedValue;
}
```

### Error Handling Pattern

```typescript
// Centralized error display component
interface ErrorDisplayProps {
  error: ApolloError | Error | null;
  onRetry?: () => void;
  onDismiss?: () => void;
}

// Mutation error handling pattern
const [mutate, { loading }] = useMutation(SOME_MUTATION, {
  onCompleted: () => {
    addToast({ type: 'success', message: t('success'), duration: 5000 });
  },
  onError: (error) => {
    addToast({ type: 'error', message: error.message });
  },
});
```

### Loading State Pattern

```typescript
// Skeleton component for tables
function TableSkeleton({ rows = 5, columns = 4 }: { rows?: number; columns?: number }) {
  return (
    <div className="animate-pulse space-y-3">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex gap-4">
          {Array.from({ length: columns }).map((_, j) => (
            <div key={j} className="h-4 bg-muted rounded flex-1" />
          ))}
        </div>
      ))}
    </div>
  );
}

// Timeout detection (30s)
function useLoadingTimeout(loading: boolean, timeout = 30000) {
  const [timedOut, setTimedOut] = useState(false);

  useEffect(() => {
    if (!loading) { setTimedOut(false); return; }
    const timer = setTimeout(() => setTimedOut(true), timeout);
    return () => clearTimeout(timer);
  }, [loading, timeout]);

  return timedOut;
}
```

### Internationalization Approach

All UI text uses `next-intl` with namespace-scoped keys:

```typescript
// messages/en.json structure
{
  "nav": { "dashboard": "Dashboard", "users": "Users", ... },
  "users": { "title": "Users", "searchPlaceholder": "Search by email or username...", ... },
  "companies": { ... },
  "events": { ... },
  "auditLogs": { ... },
  "common": { "loading": "Loading...", "loadMore": "Load More", "save": "Save", ... },
  "bulkActions": { ... },
  "validation": { "required": "This field is required", ... }
}
```

New pages add their namespace keys to both `messages/en.json` and `messages/es.json`.

## Data Models

### GraphQL Types (Backend Schema Reference)

```graphql
# Existing types used by the backoffice
type User {
  id: ID!
  email: String!
  username: String!
  phone: String
  phoneVerified: Boolean
  avatarUrl: String
  globalRole: GlobalRole!
  language: String
  theme: String
  verified: Boolean!
  notificationPreferences: NotificationPreferences
  companyRoles: [UserCompanyRole!]!
  createdAt: DateTime!
  updatedAt: DateTime!
}

enum GlobalRole { SUPERADMIN, SUPPORT, USER, MANAGER }

type Company {
  id: ID!
  name: String!
  description: String
  logoUrl: String
  contactEmail: String!
  website: String
  settings: JSON
  managers: [CompanyManager!]!
  createdAt: DateTime!
  updatedAt: DateTime!
}

type Event {
  id: ID!
  title: String!
  description: String
  category: String
  tags: [String!]
  startDate: DateTime!
  endDate: DateTime!
  visibility: EventVisibility!
  company: Company!
  venue: Venue!
  createdAt: DateTime!
  updatedAt: DateTime!
}

enum EventVisibility { DRAFT, PUBLISHED, ARCHIVED }

type Venue {
  id: ID!
  name: String!
  address: String!
  capacity: Int!
  layoutType: VenueLayoutType!
  latitude: Float
  longitude: Float
  createdAt: DateTime!
  updatedAt: DateTime!
}

enum VenueLayoutType { GENERAL_ADMISSION, SEATED, MIXED }

type TicketType {
  id: ID!
  name: String!
  description: String
  price: Int!          # cents
  currency: String!    # EUR, USD, GBP
  quantity: Int!
  soldCount: Int!
  available: Int!
  saleStart: DateTime
  saleEnd: DateTime
  eventId: ID!
}

type Order {
  id: ID!
  totalAmount: Int!
  currency: String!
  status: OrderStatus!
  eventId: ID!
  tickets: [Ticket!]!
  insertedAt: DateTime!
}

enum OrderStatus { PENDING, PAID, FAILED, REFUNDED, EXPIRED }

type Ticket {
  id: ID!
  status: TicketStatus!
  qrCodeHash: String!
  validatedAt: DateTime
  ticketType: TicketType!
  event: Event!
  insertedAt: DateTime!
}

enum TicketStatus { PENDING, ACTIVE, USED, CANCELLED, REFUNDED }

type ScannerToken {
  id: ID!
  label: String!
  entranceZone: String
  validFrom: DateTime!
  validUntil: DateTime!
  revokedAt: DateTime
  scanCount: Int!
  lastUsedAt: DateTime
}

type ScanLog {
  id: ID!
  timestamp: DateTime!
  deviceId: String!
  scanMethod: String!
  result: ScanResult!
}

enum ScanResult { VALID, ALREADY_USED, INVALID, NOT_IN_CACHE, CONFLICT }

type AuditLog {
  id: ID!
  action: String!
  resourceType: String!
  resourceId: String
  metadata: JSON
  createdAt: DateTime!
  user: User
}
```

### New GraphQL Operations Required

The following operations need to be added to `@zeny/api-client`:

```typescript
// Admin events listing with search + visibility filter
export const ADMIN_EVENTS_QUERY = gql`
  query AdminEvents($search: String, $visibility: EventVisibility, $first: Int, $after: String) {
    events(filter: { search: $search, visibility: $visibility }, first: $first, after: $after) {
      edges {
        node {
          id
          title
          startDate
          visibility
          company { id, name }
          venue { id, name }
          ticketTypes { soldCount }
        }
        cursor
      }
      pageInfo { hasNextPage, endCursor }
    }
  }
`;

// Event orders for admin view
export const ADMIN_EVENT_ORDERS_QUERY = gql`
  query AdminEventOrders($eventId: ID!, $first: Int, $after: String) {
    eventOrders(eventId: $eventId, first: $first, after: $after) {
      edges {
        node {
          id
          status
          totalAmount
          currency
          tickets { id, status, ticketType { name } }
          user { email }
          insertedAt
        }
        cursor
      }
      pageInfo { hasNextPage, endCursor }
    }
  }
`;

// Admin ticket detail with scan history
export const ADMIN_TICKET_QUERY = gql`
  query AdminTicket($id: ID!) {
    ticket(id: $id) {
      id
      status
      qrCodeHash
      validatedAt
      ticketType { id, name, price, currency }
      event { id, title }
      user { id, username, email }
      scanLogs {
        id
        timestamp
        deviceId
        scanMethod
        result
      }
      insertedAt
    }
  }
`;

// User audit logs (for user detail page)
export const USER_AUDIT_LOGS_QUERY = gql`
  query UserAuditLogs($userId: ID!, $limit: Int) {
    auditLogs(userId: $userId, limit: $limit, offset: 0) {
      entries {
        id
        action
        resourceType
        resourceId
        metadata
        createdAt
      }
      total
    }
  }
`;

// Health check
export const HEALTH_CHECK_QUERY = gql`
  query HealthCheck {
    healthCheck {
      api: Boolean!
      database: Boolean!
      redis: Boolean!
      meilisearch: Boolean!
    }
  }
`;
```

### Client-Side State Models

```typescript
// Zustand store for toast notifications
interface ToastState {
  toasts: Toast[];
  addToast: (toast: Omit<Toast, 'id'>) => void;
  removeToast: (id: string) => void;
}

// Selection state (per-page, not global)
// Managed via useState in each listing page component

// Form state managed by react-hook-form (no global store needed)
```

### Zod Validation Schemas

```typescript
// User creation
const createUserSchema = z.object({
  email: z.string().email('Invalid email format'),
  username: z.string().min(3, 'Min 3 characters').max(50, 'Max 50 characters'),
  password: z.string()
    .min(8, 'Min 8 characters')
    .max(72, 'Max 72 characters')
    .regex(/[A-Z]/, 'Must contain uppercase letter')
    .regex(/[a-z]/, 'Must contain lowercase letter')
    .regex(/\d/, 'Must contain a digit'),
});

// Company creation
const createCompanySchema = z.object({
  name: z.string().min(2, 'Min 2 characters').max(100, 'Max 100 characters'),
  contactEmail: z.string().email('Invalid email format'),
  description: z.string().max(500).optional(),
  website: z.string().url('Invalid URL').optional().or(z.literal('')),
});

// Event creation
const createEventSchema = z.object({
  title: z.string().min(1, 'Required').max(200, 'Max 200 characters'),
  startDate: z.string().datetime(),
  endDate: z.string().datetime(),
  companyId: z.string().uuid('Select a company'),
  venueId: z.string().uuid('Select a venue'),
  description: z.string().optional(),
  category: z.string().optional(),
}).refine(
  (data) => new Date(data.startDate) < new Date(data.endDate),
  { message: 'Start date must be before end date', path: ['endDate'] }
);

// Ticket type creation
const createTicketTypeSchema = z.object({
  name: z.string().min(1).max(255),
  price: z.number().int().min(0),
  currency: z.enum(['EUR', 'USD', 'GBP']),
  quantity: z.number().int().min(1),
  saleStart: z.string().datetime().optional(),
  saleEnd: z.string().datetime().optional(),
}).refine(
  (data) => {
    if (data.saleStart && data.saleEnd) {
      return new Date(data.saleStart) < new Date(data.saleEnd);
    }
    return true;
  },
  { message: 'Sale start must be before sale end', path: ['saleEnd'] }
);

// Venue creation
const createVenueSchema = z.object({
  name: z.string().min(1).max(200),
  address: z.string().min(1).max(500),
  capacity: z.number().int().min(1).max(500_000),
  layoutType: z.enum(['general_admission', 'seated', 'mixed']),
});

// Scanner token creation
const createScannerTokenSchema = z.object({
  label: z.string().min(1).max(50),
  validFrom: z.string().datetime(),
  validUntil: z.string().datetime(),
}).refine(
  (data) => new Date(data.validFrom) < new Date(data.validUntil),
  { message: 'Valid from must be before valid until', path: ['validUntil'] }
);

// Invite manager
const inviteManagerSchema = z.object({
  email: z.string().email('Invalid email format'),
  role: z.enum(['MANAGER', 'COMPANY_ADMIN']),
});

// Audit log date range filter
const auditLogFilterSchema = z.object({
  from: z.string().datetime().optional(),
  to: z.string().datetime().optional(),
}).refine(
  (data) => {
    if (data.from && data.to) {
      return new Date(data.from) <= new Date(data.to);
    }
    return true;
  },
  { message: 'Start date cannot be after end date', path: ['to'] }
);
```


## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Debounce delays query execution

*For any* sequence of search input changes, the GraphQL query should only be triggered after 300ms of inactivity (no further changes), and the query variable should equal the final input value.

**Validates: Requirements 1.2, 4.2, 8.2**

### Property 2: Role filter produces correct subset

*For any* selected role filter value and any array of users, the displayed list should contain only users whose `globalRole` matches the selected filter value. When no filter is selected, all users should be displayed.

**Validates: Requirements 1.3**

### Property 3: Load More visibility equals hasNextPage

*For any* pagination response, the "Load More" button should be visible if and only if `pageInfo.hasNextPage` is true.

**Validates: Requirements 1.5, 1.6, 4.4**


### Property 4: SUPPORT role hides modification actions

*For any* page in the admin panel and any user with `globalRole === 'SUPPORT'`, all mutation-triggering UI elements (role selectors, delete buttons, create buttons, edit forms) should not be rendered, while read-only content (tables, detail views, filters, search) remains accessible.

**Validates: Requirements 1.8, 2.6, 4.7, 14.8**

### Property 5: Mutation error reverts optimistic state

*For any* mutation that fails (updateGlobalRole, publishEvent, archiveEvent, cancelTicket), the UI state of the affected field should revert to its value before the mutation was initiated.

**Validates: Requirements 2.5, 9.6, 12.4**

### Property 6: Zod schema rejects invalid passwords

*For any* string that violates the password constraints (length < 8, length > 72, missing uppercase, missing lowercase, or missing digit), the `createUserSchema` validation should produce at least one error and prevent form submission.

**Validates: Requirements 3.4**


### Property 7: Zod schema rejects invalid emails

*For any* string that does not match a valid email format, the email field validation in all form schemas (createUser, createCompany, inviteManager) should produce an error.

**Validates: Requirements 3.6, 6.4**

### Property 8: Form error preserves all field values

*For any* form submission that results in a mutation error (server-side), all form field values should remain unchanged and editable after the error is displayed.

**Validates: Requirements 3.8, 5.5, 6.6, 9.5, 10.8, 11.7, 13.4, 19.4**

### Property 9: Date range validation rejects invalid ranges

*For any* pair of dates where the start date is strictly after the end date, the validation schema should produce an error on the end date field. This applies to event creation (startDate/endDate), ticket type sale windows (saleStart/saleEnd), scanner token validity (validFrom/validUntil), and audit log filters (from/to).

**Validates: Requirements 10.3, 14.4**


### Property 10: Visibility-based action gating

*For any* event, the available actions should be determined by its visibility state: DRAFT shows publish and archive; PUBLISHED shows only archive; ARCHIVED shows neither publish nor archive.

**Validates: Requirements 9.8, 9.9**

### Property 11: Venue selector disabled without company selection

*For any* form state where `companyId` is empty or undefined, the venue selector should be disabled. When a `companyId` is set, the venue selector should be enabled and populated only with venues belonging to that company.

**Validates: Requirements 10.5, 10.6**

### Property 12: Ticket type delete disabled when tickets sold

*For any* ticket type where `soldCount > 0`, the delete action should be disabled and a message should indicate that ticket types with sold tickets cannot be deleted.

**Validates: Requirements 11.5**


### Property 13: Ticket statistics aggregation correctness

*For any* array of ticket types with `price`, `soldCount`, `currency`, and `quantity` fields, the computed aggregate statistics should satisfy: `totalSold = sum(soldCount)`, `totalRevenue = sum(price * soldCount)`, and `remaining = sum(quantity - soldCount)`.

**Validates: Requirements 12.6**

### Property 14: Bulk action result accounting

*For any* set of N mutations executed via `Promise.allSettled`, the `BulkActionResult` should satisfy: `succeeded + failed === total === N`, and the `failures` array length should equal `failed`.

**Validates: Requirements 16.5, 16.6**

### Property 15: Select all selects all visible entities

*For any* array of visible entities on the current page, clicking "select all" should result in `selectedIds.size === entities.length`, and all entity IDs should be present in the set.

**Validates: Requirements 16.7**


### Property 16: Selection cleared after bulk action completion

*For any* bulk action that completes (whether fully successful or with partial failures), the selection set should be empty and the bulk actions toolbar should be hidden.

**Validates: Requirements 16.8**

### Property 17: Auth guard redirects unauthorized users

*For any* user state where: (a) no valid tokens exist → redirect to `/login`, (b) user has `globalRole` of USER or MANAGER → redirect to `/unauthorized`, (c) refresh token is expired/invalid → clear auth state and redirect to `/login`.

**Validates: Requirements 18.1, 18.2, 18.5, 18.6**

### Property 18: Submit button disabled during mutation

*For any* form where a mutation is in progress (`loading === true`), the submit button should have the `disabled` attribute set to prevent duplicate submissions.

**Validates: Requirements 19.6**


### Property 19: Toast auto-dismissal timing

*For any* success toast notification, it should be automatically removed from the toast store after 5000ms. Error toasts should persist until manually dismissed.

**Validates: Requirements 19.3**

### Property 20: Loading timeout detection

*For any* loading state that persists for more than 30,000ms without resolving, the `useLoadingTimeout` hook should return `true`, triggering a timeout error display.

**Validates: Requirements 19.7**

### Property 21: CSV export respects selection state

*For any* data array and selection set: if the selection is non-empty, the exported CSV should contain only the selected rows; if the selection is empty, the exported CSV should contain all loaded rows.

**Validates: Requirements 22.4**


### Property 22: CSV filename format

*For any* entity type string and current date, the generated filename should match the pattern `{entityType}-export-YYYY-MM-DD.csv` where YYYY-MM-DD is the ISO date string.

**Validates: Requirements 22.5**

### Property 23: CSV RFC 4180 compliance

*For any* cell value containing a comma, double quote, or newline character, the `objectsToCsv` function should enclose the value in double quotes and escape internal double quotes by doubling them. The output should be prefixed with a UTF-8 BOM character.

**Validates: Requirements 22.6**

### Property 24: CSV row limit enforcement

*For any* data array with length exceeding 10,000 rows, the `generateCsvExport` function should return exactly 10,000 data rows (plus header) and set `truncated` to `true`.

**Validates: Requirements 22.8**


### Property 25: Active scanner token count

*For any* array of scanner tokens, the displayed active count should equal the number of tokens where `revokedAt` is null AND `validUntil` is in the future (greater than current time).

**Validates: Requirements 21.6**

### Property 26: Zod schema rejects invalid entity names

*For any* string with length outside the valid range (company name: 2-100, venue name: 1-200, event title: 1-200, username: 3-50, ticket type name: 1-255, scanner token label: 1-50), the corresponding zod schema should produce a validation error.

**Validates: Requirements 3.7, 6.3, 10.9, 13.5**

## Error Handling

### Error Categories and Responses

| Error Type | Source | UI Response |
|---|---|---|
| GraphQL query error | Apollo `error` | Error container with message + retry button |
| Mutation error | Apollo `onError` | Error toast (persistent) + form state preserved |
| Network error | `networkError` in ApolloError | Connection error banner + retry button |
| Validation error | Zod schema | Inline field-level error messages |
| Auth error (UNAUTHENTICATED) | GraphQL response | Silent refresh → retry → redirect to login |
| Timeout (30s) | `useLoadingTimeout` hook | Timeout message + retry option |
| Partial bulk failure | `Promise.allSettled` | Summary dialog with success/failure counts |

### Error Propagation Flow

```mermaid
graph TD
    A[GraphQL Operation] --> B{Response Type}
    B -->|Success| C[Update UI + Toast]
    B -->|Auth Error| D[Refresh Link intercepts]
    D -->|Refresh OK| E[Retry original operation]
    D -->|Refresh Fail| F[Redirect to /login]
    B -->|Mutation Error| G[Display error + preserve form]
    B -->|Network Error| H[Connection error banner]
    B -->|Query Error| I[Error container + retry]
```

### Retry Strategy

- **Query errors**: Manual retry via button click (calls `refetch()`)
- **Network errors**: Manual retry via button click
- **Token refresh**: Automatic (up to 3 retries with 1s intervals)
- **Bulk actions**: No automatic retry; user reviews summary and can re-select failed items


## Testing Strategy

### Dual Testing Approach

The backoffice admin panel uses both unit/example tests and property-based tests for comprehensive coverage.

### Unit Tests (Jest + React Testing Library)

Unit tests cover specific examples, integration points, and edge cases:

- **Component rendering**: Verify each page renders correctly with mock Apollo data
- **User interactions**: Click handlers, form submissions, navigation
- **Error states**: Mock Apollo errors and verify error UI appears
- **Loading states**: Verify skeletons render during loading
- **Role gating**: Verify SUPPORT users see read-only views
- **Edge cases**: Self-role modification disabled, delete disabled for sold tickets, empty states

### Property-Based Tests (fast-check)

Property tests verify universal properties across generated inputs. Use `fast-check` as the PBT library for TypeScript.

**Configuration:**
- Minimum 100 iterations per property test
- Each test tagged with: `Feature: backoffice-admin-panel, Property {N}: {title}`

**Properties to implement:**

1. **Debounce hook** — Pure function, easy to test with generated input sequences
2. **Role filter** — Pure filter function on arrays
3. **Zod schemas** — Generate invalid inputs and verify rejection
4. **CSV export** — Generate data with special characters, verify RFC 4180 compliance
5. **Bulk action result accounting** — Generate mixed success/failure arrays
6. **Ticket statistics aggregation** — Generate ticket type arrays, verify sums
7. **Date range validation** — Generate date pairs, verify constraint
8. **Visibility action gating** — Generate visibility states, verify button presence
9. **Select all** — Generate entity arrays, verify selection completeness
10. **Active scanner token count** — Generate token arrays with various states

### Integration Tests (Playwright)

E2E tests for critical user flows:

- Login → Dashboard → Navigate to Users → Search → View Detail
- Create User → Verify navigation to detail
- Bulk select → Export CSV → Verify download
- Event lifecycle: Create → Publish → Archive
- Auth guard: Unauthenticated redirect, unauthorized role redirect

### Test File Organization

```
apps/backoffice/
├── __tests__/
│   ├── components/
│   │   ├── admin/
│   │   │   ├── data-table.test.tsx
│   │   │   ├── bulk-actions.test.tsx
│   │   │   ├── confirm-dialog.test.tsx
│   │   │   └── ...
│   │   └── auth/
│   │       └── login-form.test.tsx
│   ├── lib/
│   │   ├── csv-export.test.ts
│   │   ├── csv-export.property.test.ts    ← PBT
│   │   ├── debounce.property.test.ts      ← PBT
│   │   ├── validation-schemas.property.test.ts ← PBT
│   │   ├── bulk-actions.property.test.ts  ← PBT
│   │   ├── ticket-stats.property.test.ts  ← PBT
│   │   └── auth/
│   │       └── roles.test.ts
│   └── pages/
│       ├── users.test.tsx
│       ├── companies.test.tsx
│       ├── events.test.tsx
│       └── audit-logs.test.tsx
└── e2e/
    ├── auth.spec.ts
    ├── users.spec.ts
    ├── events.spec.ts
    └── csv-export.spec.ts
```

### Coverage Targets

- Overall: ≥ 80% line coverage
- Critical paths (auth, CSV export, validation): ≥ 90%
- Property tests: 100 iterations minimum per property
