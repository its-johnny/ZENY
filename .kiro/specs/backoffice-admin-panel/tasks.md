# Implementation Plan: Backoffice Admin Panel

> [!WARNING]
> **SUPERSEDED SPECIFICATION**
> This specification has been **SUPERSEDED** by the unified web platform spec: [unified-web-platform-redesign/tasks.md](file:///c:/Users/sellm/Documents/ZENY/.kiro/specs/unified-web-platform-redesign/tasks.md).
> The standalone `apps/backoffice` is being merged into `apps/web` under the `/backoffice/*` namespace. Do not use this document for implementation.


## Overview

This plan extends the existing `apps/backoffice` Next.js 14+ application into a fully operational administration tool. Tasks are ordered by dependency: shared infrastructure first, then entity pages (users, companies, events), then cross-cutting concerns (bulk actions, CSV export, accessibility), and finally testing. All code uses TypeScript with the existing stack (Apollo Client, react-hook-form, zod, zustand, next-intl, shadcn/ui, Tailwind CSS).

## Tasks

- [x] 1. Shared infrastructure and reusable components
  - [x] 1.1 Create the reusable DataTable component
    - Create `apps/backoffice/components/admin/data-table.tsx` implementing the `DataTableProps<T>` interface from the design
    - Support columns, cursor pagination (Load More), optional row selection with checkboxes, optional search input with debounce, loading skeleton, error state with retry, and empty state message
    - Use `@zeny/ui` primitives (Button, Input, Card) and Tailwind for styling
    - Add aria-labels for selection checkboxes and keyboard navigation support
    - _Requirements: 1.1, 1.4, 1.5, 1.6, 1.7, 4.1, 4.3, 4.4, 8.1, 8.4, 20.2, 20.3, 20.4_

  - [x] 1.2 Create the toast notification system with zustand store
    - Create `apps/backoffice/lib/stores/toast-store.ts` implementing the `ToastStore` interface
    - Create `apps/backoffice/components/admin/toast-container.tsx` rendering toasts with auto-dismiss (5s for success, persistent for error)
    - Add toast container to the admin layout
    - Support success, error, and info variants with appropriate icons and colors
    - _Requirements: 19.3, 19.4_

  - [x] 1.3 Create the ConfirmDialog component
    - Create `apps/backoffice/components/admin/confirm-dialog.tsx` implementing the `ConfirmDialogProps` interface
    - Use Radix Dialog from `@zeny/ui`, support default and destructive variants
    - Include loading state on confirm button, keyboard dismiss with Escape
    - _Requirements: 5.4, 7.4, 9.3, 9.4, 11.4, 12.3, 16.4, 21.4_

  - [x] 1.4 Create the DetailView layout component
    - Create `apps/backoffice/components/admin/detail-view.tsx` implementing the `DetailViewProps` interface
    - Include breadcrumb navigation, title/subtitle, action buttons area, and children slot
    - _Requirements: 2.1, 5.1, 9.1_

  - [x] 1.5 Create shared form patterns and validation schemas
    - Create `apps/backoffice/lib/validation/schemas.ts` with all zod schemas from the design (createUser, createCompany, createEvent, createTicketType, createVenue, createScannerToken, inviteManager, auditLogFilter)
    - Create `apps/backoffice/components/admin/form-field.tsx` wrapper integrating react-hook-form with `@zeny/ui` Form components
    - _Requirements: 3.4, 3.6, 3.7, 6.3, 6.4, 6.5, 10.3, 10.7, 10.9, 11.6, 13.5, 13.7, 14.4_

  - [x] 1.6 Create the useDebounce hook and useLoadingTimeout hook
    - Create `apps/backoffice/lib/hooks/use-debounce.ts` with 300ms default delay
    - Create `apps/backoffice/lib/hooks/use-loading-timeout.ts` with 30s default timeout
    - _Requirements: 1.2, 4.2, 8.2, 19.7_

  - [x] 1.7 Create error display and loading skeleton components
    - Create `apps/backoffice/components/admin/error-display.tsx` with retry button and dismiss action
    - Create `apps/backoffice/components/admin/table-skeleton.tsx` for table loading states
    - Create `apps/backoffice/components/admin/page-skeleton.tsx` for detail page loading states
    - _Requirements: 19.1, 19.2, 19.5_

  - [x] 1.8 Add new GraphQL operations to @zeny/api-client
    - Add `ADMIN_EVENTS_QUERY` with search + visibility filter + cursor pagination
    - Add `ADMIN_EVENT_ORDERS_QUERY` for event orders listing
    - Add `ADMIN_TICKET_QUERY` with scan history
    - Add `USER_AUDIT_LOGS_QUERY` for user detail page
    - Add `HEALTH_CHECK_QUERY` for dashboard health status
    - Add mutations: `createEvent`, `updateEvent`, `publishEvent`, `archiveEvent`, `createTicketType`, `updateTicketType`, `deleteTicketType`, `createVenue`, `updateVenue`, `createScannerToken`, `revokeScannerToken`, `cancelTicket`
    - _Requirements: 8.1, 9.2, 9.3, 9.4, 10.1, 11.2, 11.3, 11.4, 12.1, 12.3, 13.2, 13.3, 15.4, 21.2, 21.4_

- [x] 2. User management pages
  - [x] 2.1 Enhance the users listing page with DataTable integration
    - Refactor `apps/backoffice/app/(admin)/users/page.tsx` to use the new DataTable component
    - Add role filter dropdown (SUPERADMIN, SUPPORT, USER, MANAGER)
    - Add debounced search by email/username
    - Add row selection checkboxes for bulk actions
    - Implement role-based UI gating (SUPPORT sees read-only)
    - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 1.7, 1.8_

  - [x] 2.2 Create the user detail page
    - Create `apps/backoffice/app/(admin)/users/[id]/page.tsx`
    - Display all user fields: username, email, phone, avatar, language, theme, notification preferences, global role, verified status, company roles, creation date
    - Add role selector (USER, SUPPORT, SUPERADMIN) with updateGlobalRole mutation, success toast, error revert
    - Display 10 most recent audit log entries for the user
    - Disable self-role modification with explanatory message
    - Hide role controls for SUPPORT users
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 2.7_

  - [x] 2.3 Create the user creation page
    - Create `apps/backoffice/app/(admin)/users/create/page.tsx`
    - Implement form with email, username, password fields using react-hook-form + zod
    - Client-side validation: email format, username 3-50 chars, password rules (8-72 chars, uppercase, lowercase, digit)
    - Call register mutation on submit, navigate to detail page on success
    - Display server errors (email taken, username taken) preserving form state
    - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 3.7, 3.8_

  - [x]* 2.4 Write property tests for user validation schemas
    - **Property 6: Zod schema rejects invalid passwords**
    - **Property 7: Zod schema rejects invalid emails**
    - **Property 26: Zod schema rejects invalid entity names (username 3-50)**
    - **Validates: Requirements 3.4, 3.6, 3.7**

- [x] 3. Company management pages
  - [x] 3.1 Enhance the companies listing page with DataTable integration
    - Refactor `apps/backoffice/app/(admin)/companies/page.tsx` to use the new DataTable component
    - Add debounced search by company name
    - Add row selection checkboxes for bulk actions
    - Display columns: name (with logo), contact email, website, member count, creation date
    - Navigate to detail page on row click
    - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 4.7_

  - [x] 3.2 Create the company detail page with member and venue management
    - Create `apps/backoffice/app/(admin)/companies/[id]/page.tsx`
    - Display company fields: name, description, logo, contact email, website, settings (JSON), creation date
    - Implement inline edit form with updateCompany mutation
    - Create `apps/backoffice/components/admin/member-manager.tsx` — list members, invite form (email + role), remove with confirmation
    - Create `apps/backoffice/components/admin/venue-manager.tsx` — list venues, create/edit venue forms
    - Display company events (20 most recent) with title, start date, visibility
    - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.5, 5.6, 5.7, 7.1, 7.2, 7.3, 7.4, 7.5, 7.6, 7.7, 7.8, 13.1, 13.2, 13.3, 13.4, 13.5, 13.6, 13.7_

  - [x] 3.3 Create the company creation page
    - Create `apps/backoffice/app/(admin)/companies/create/page.tsx`
    - Implement form with name (2-100 chars), contact email, optional description (max 500), optional website (URL format)
    - Call createCompany mutation, navigate to detail page on success
    - Display server errors preserving form state
    - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.5, 6.6_

  - [x]* 3.4 Write property tests for company/venue validation schemas
    - **Property 7: Zod schema rejects invalid emails (company contact email)**
    - **Property 26: Zod schema rejects invalid entity names (company 2-100, venue 1-200)**
    - **Validates: Requirements 6.3, 6.4, 13.5**

- [x] 4. Event management pages
  - [x] 4.1 Create the events listing page with DataTable integration
    - Refactor `apps/backoffice/app/(admin)/events/page.tsx` to use the new DataTable component
    - Add debounced search by event title
    - Add visibility filter dropdown (DRAFT, PUBLISHED, ARCHIVED)
    - Display columns: title, company name, venue, start date, visibility badge, ticket count
    - Navigate to detail page on row click
    - Add row selection checkboxes for bulk actions
    - _Requirements: 8.1, 8.2, 8.3, 8.4, 8.5, 8.6, 8.7, 8.8_

  - [x] 4.2 Create the event detail page with ticket types, orders, and scanner tokens
    - Create `apps/backoffice/app/(admin)/events/[id]/page.tsx`
    - Display all event fields with inline edit form and updateEvent mutation
    - Implement publish/archive actions with confirmation dialogs and visibility-based gating
    - Create `apps/backoffice/components/admin/ticket-type-manager.tsx` — list, create, edit, delete (disabled if soldCount > 0)
    - Create `apps/backoffice/components/admin/order-list.tsx` — paginated orders with ticket details, cancel ticket action
    - Create `apps/backoffice/components/admin/scanner-token-manager.tsx` — list tokens, create with copy-to-clipboard, revoke with confirmation, active count display
    - Display aggregate ticket statistics: total sold, total revenue, remaining
    - _Requirements: 9.1, 9.2, 9.3, 9.4, 9.5, 9.6, 9.7, 9.8, 9.9, 11.1, 11.2, 11.3, 11.4, 11.5, 11.6, 11.7, 12.1, 12.2, 12.3, 12.4, 12.5, 12.6, 21.1, 21.2, 21.3, 21.4, 21.5, 21.6, 21.7_

  - [x] 4.3 Create the event creation page
    - Create `apps/backoffice/app/(admin)/events/create/page.tsx`
    - Implement form with title (max 200), start date, end date, company selector, venue selector (disabled until company selected, filtered by company), description, category
    - Client-side validation: required fields, start < end date, title max length
    - Call createEvent mutation, navigate to detail page on success
    - _Requirements: 10.1, 10.2, 10.3, 10.4, 10.5, 10.6, 10.7, 10.8, 10.9_

  - [x]* 4.4 Write property tests for event-related logic
    - **Property 9: Date range validation rejects invalid ranges**
    - **Property 10: Visibility-based action gating**
    - **Property 11: Venue selector disabled without company selection**
    - **Property 12: Ticket type delete disabled when tickets sold**
    - **Property 13: Ticket statistics aggregation correctness**
    - **Property 25: Active scanner token count**
    - **Property 26: Zod schema rejects invalid entity names (event title 1-200, ticket type 1-255, scanner token label 1-50)**
    - **Validates: Requirements 9.8, 9.9, 10.3, 10.5, 10.6, 11.5, 12.6, 14.4, 21.6**

- [x] 5. Checkpoint - Ensure all entity pages compile and render
  - Ensure all tests pass, ask the user if questions arise.

- [x] 6. Dashboard enhancement
  - [x] 6.1 Enhance the dashboard page with statistics and health
    - Refactor `apps/backoffice/app/(admin)/dashboard/page.tsx`
    - Display platform statistics cards: total users, total companies, total events, total tickets sold with trend indicators (30-day comparison)
    - Display system health status (API, database, Redis, Meilisearch) with operational/degraded/down states
    - Display recent activity: 5 latest user registrations, 5 latest events, 5 latest orders
    - Fetch fresh data on each page load via GraphQL
    - Handle health check timeout (5s) showing service as "down"
    - _Requirements: 15.1, 15.2, 15.3, 15.4, 15.5, 15.6_

- [x] 7. Audit logs enhancement
  - [x] 7.1 Enhance the audit logs page with filters and expandable entries
    - Refactor `apps/backoffice/app/(admin)/audit-logs/page.tsx`
    - Add filters: user, action type (selectable list), date range (with validation)
    - Implement expandable rows showing full metadata as formatted JSON
    - Use offset pagination with page size 50, display total count
    - Display empty state when no entries match filters
    - Handle query errors with retry action
    - _Requirements: 14.1, 14.2, 14.3, 14.4, 14.5, 14.6, 14.7, 14.8, 14.9_

- [x] 8. Bulk actions and CSV export
  - [x] 8.1 Implement bulk actions toolbar and execution logic
    - Enhance `apps/backoffice/components/admin/bulk-actions.tsx`
    - Implement entity-specific action sets: users (export CSV, assign role), events (export CSV, publish, archive)
    - Add "select all" checkbox in DataTable header
    - Implement `executeBulkAction` with `Promise.allSettled` pattern
    - Display confirmation dialog with affected entity count before execution
    - Display summary after completion (successes, failures, failed identifiers)
    - Clear selection and hide toolbar after completion
    - _Requirements: 16.1, 16.2, 16.4, 16.5, 16.6, 16.7, 16.8_

  - [x] 8.2 Enhance CSV export with UTF-8 BOM and row limit
    - Refactor `apps/backoffice/lib/csv-export.ts` to implement `generateCsvExport` from the design
    - Add UTF-8 BOM prefix, 10,000-row limit with truncation flag
    - Implement RFC 4180 compliance (comma/quote/newline escaping)
    - Export selected rows when selection exists, all loaded rows otherwise
    - Generate filename as `{entity}-export-YYYY-MM-DD.csv`
    - Define column mappings for users, events, and companies
    - Disable export when no data is loaded
    - _Requirements: 16.3, 22.1, 22.2, 22.3, 22.4, 22.5, 22.6, 22.7, 22.8_

  - [x]* 8.3 Write property tests for bulk actions and CSV export
    - **Property 14: Bulk action result accounting**
    - **Property 15: Select all selects all visible entities**
    - **Property 16: Selection cleared after bulk action completion**
    - **Property 21: CSV export respects selection state**
    - **Property 22: CSV filename format**
    - **Property 23: CSV RFC 4180 compliance**
    - **Property 24: CSV row limit enforcement**
    - **Validates: Requirements 16.5, 16.6, 16.7, 16.8, 22.4, 22.5, 22.6, 22.8**

- [x] 9. Navigation, layout, and i18n
  - [x] 9.1 Enhance sidebar navigation and layout
    - Update `apps/backoffice/components/admin/sidebar.tsx` to include all navigation links (Dashboard, Users, Companies, Events, Audit Logs) with active state indicator
    - Display logged-in user email and role in sidebar footer
    - Add logout button with session invalidation and redirect
    - Add language switcher (Spanish/English) using next-intl
    - Ensure client-side navigation without full page reload
    - _Requirements: 17.1, 17.2, 17.3, 17.4, 17.5, 17.6, 17.7_

  - [x] 9.2 Add i18n translation keys for all new pages
    - Update `apps/backoffice/messages/en.json` with all namespace keys (nav, users, companies, events, auditLogs, common, bulkActions, validation, dashboard, tickets, scannerTokens)
    - Update `apps/backoffice/messages/es.json` with Spanish translations for all keys
    - _Requirements: 17.6_

- [x] 10. Checkpoint - Ensure all features integrate correctly
  - Ensure all tests pass, ask the user if questions arise.

- [x] 11. Error handling, auth guards, and loading states
  - [x] 11.1 Implement auth guard and role-based access patterns
    - Verify server-side cookie check in `app/(admin)/layout.tsx` redirects to /login
    - Verify `AuthProvider` role check redirects USER/MANAGER to /unauthorized
    - Implement silent refresh retry (3 attempts, 1s intervals) before redirect
    - Create `apps/backoffice/lib/hooks/use-is-super-admin.ts` for role-based UI gating
    - _Requirements: 18.1, 18.2, 18.3, 18.4, 18.5, 18.6, 18.7_

  - [x] 11.2 Wire error handling and loading states across all pages
    - Ensure all mutation forms disable submit button during loading
    - Ensure all mutation errors preserve form state
    - Ensure all query errors show error display with retry
    - Ensure loading timeout (30s) triggers timeout message
    - Wire toast notifications for all mutation success/error callbacks
    - _Requirements: 19.1, 19.2, 19.3, 19.4, 19.5, 19.6, 19.7_

  - [x]* 11.3 Write property tests for auth and UI state
    - **Property 1: Debounce delays query execution**
    - **Property 3: Load More visibility equals hasNextPage**
    - **Property 4: SUPPORT role hides modification actions**
    - **Property 5: Mutation error reverts optimistic state**
    - **Property 8: Form error preserves all field values**
    - **Property 17: Auth guard redirects unauthorized users**
    - **Property 18: Submit button disabled during mutation**
    - **Property 19: Toast auto-dismissal timing**
    - **Property 20: Loading timeout detection**
    - **Validates: Requirements 1.2, 1.5, 1.8, 2.5, 3.8, 18.1, 18.2, 18.5, 18.6, 19.3, 19.6, 19.7**

- [x] 12. Accessibility and responsive design
  - [x] 12.1 Implement accessibility compliance across all components
    - Audit all interactive elements for aria-labels (icon-only buttons, checkboxes, selectors)
    - Ensure keyboard navigation: Tab for focus, Enter/Space for activation, Escape for dismiss
    - Verify color contrast ratios (4.5:1 normal text, 3:1 large text)
    - Add 2px focus indicators with 3:1 contrast ratio
    - Respect `prefers-reduced-motion` media query for animations
    - Ensure semantic HTML (nav, main, section, table, button, form elements)
    - Verify no horizontal scroll on screens ≥1024px
    - _Requirements: 20.1, 20.2, 20.3, 20.4, 20.5, 20.6, 20.7_

- [x] 13. Final checkpoint - Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [x] 14. Integration tests
  - [x]* 14.1 Write Playwright E2E tests for critical flows
    - Auth flow: unauthenticated redirect, unauthorized role redirect, successful login
    - User management: navigate to users → search → view detail → change role
    - Event lifecycle: create event → publish → archive
    - Bulk actions: select users → export CSV → verify download
    - Navigation: sidebar links, breadcrumbs, language switcher
    - _Requirements: 18.1, 18.2, 1.2, 2.2, 9.3, 9.4, 16.3, 17.1, 17.7_

## Notes

- Tasks marked with `*` are optional and can be skipped for faster MVP
- Each task references specific requirements for traceability
- Checkpoints ensure incremental validation
- Property tests validate universal correctness properties from the design document
- Unit tests validate specific examples and edge cases
- All GraphQL operations go in `@zeny/api-client`, not inline in components
- The backend (Elixir/Phoenix + Absinthe) already has all resolvers and mutations — this plan is frontend-only
- Use existing patterns from the codebase: Apollo `useQuery`/`useMutation`, `useAuthStore`, `next-intl` `useTranslations`

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1", "1.2", "1.3", "1.4", "1.5", "1.6", "1.7", "1.8"] },
    { "id": 1, "tasks": ["2.1", "3.1", "4.1", "9.1", "9.2"] },
    { "id": 2, "tasks": ["2.2", "2.3", "3.2", "3.3", "4.2", "4.3"] },
    { "id": 3, "tasks": ["2.4", "3.4", "4.4", "6.1", "7.1"] },
    { "id": 4, "tasks": ["8.1", "8.2"] },
    { "id": 5, "tasks": ["8.3", "11.1", "11.2"] },
    { "id": 6, "tasks": ["11.3", "12.1"] },
    { "id": 7, "tasks": ["14.1"] }
  ]
}
```
