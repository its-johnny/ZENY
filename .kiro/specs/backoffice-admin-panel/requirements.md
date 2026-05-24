# Requirements Document

> [!WARNING]
> **SUPERSEDED SPECIFICATION**
> This specification has been **SUPERSEDED** by the unified web platform spec: [unified-web-platform-redesign/requirements.md](file:///c:/Users/sellm/Documents/ZENY/.kiro/specs/unified-web-platform-redesign/requirements.md).
> The standalone `apps/backoffice` is being merged into `apps/web` under the `/backoffice/*` namespace. Do not use this document for new implementations.


## Introduction

The Backoffice Admin Panel is a comprehensive administration interface for the ZENY ticketing platform, accessible at `backoffice.zeny.es` (port 3001 locally). It enables SUPERADMIN and SUPPORT team members to manage all platform entities — users, companies, events, tickets, and venues — and to assist users with problems. The panel also incorporates event management features previously exclusive to the mobile Manager app, making them accessible from a desktop browser for convenience.

The backoffice already has foundational infrastructure: authentication (login, silent refresh, role guard), a sidebar navigation, and basic listing pages for users, companies, events, and audit logs. This spec extends it into a fully operational administration tool suitable for a university thesis (TFG) demo.

## Glossary

- **Backoffice**: The Next.js administrative web application at `apps/backoffice`
- **Admin**: A user with SUPERADMIN global role who has full platform access
- **Support_Agent**: A user with SUPPORT global role who can view and assist users but cannot modify system configuration
- **Admin_Panel**: The authenticated admin area within the Backoffice (route group `(admin)`)
- **Data_Table**: A paginated, searchable, sortable table component for listing entities
- **Detail_View**: A page showing all information about a single entity with edit capabilities
- **Bulk_Action**: An operation applied to multiple selected entities simultaneously
- **Cursor_Pagination**: Relay-style pagination using `first`, `after`, `edges`, `pageInfo`, `endCursor`
- **Ticket_Type**: A category of ticket for an event (e.g., General Admission, VIP) with price and quantity
- **Order**: A purchase transaction containing one or more tickets
- **Scanner_Token**: A cryptographic token that authorizes a device to scan tickets at an event
- **Audit_Log**: An immutable record of administrative actions for compliance

## Requirements

### Requirement 1: User Listing and Search

**User Story:** As an Admin, I want to list and search all platform users, so that I can find and manage user accounts.

#### Acceptance Criteria

1. WHEN an Admin navigates to the users page, THE Admin_Panel SHALL display a Data_Table of users with columns: username, email, global role, verified status, and creation date
2. WHEN an Admin enters a search term of at least 1 character, THE Admin_Panel SHALL filter users by email or username using the backend search parameter with a 300ms debounce delay before sending the request
3. WHEN an Admin selects a role filter, THE Admin_Panel SHALL display only users matching the selected global role (SUPERADMIN, SUPPORT, USER, or MANAGER)
4. THE Admin_Panel SHALL use Cursor_Pagination with a page size of 20 users per request
5. WHEN an Admin clicks "Load More" and the previous response indicates hasNextPage is true, THE Admin_Panel SHALL fetch the next page using the endCursor from the previous response
6. IF the previous response indicates hasNextPage is false, THEN THE Admin_Panel SHALL hide the "Load More" button
7. IF a search or filter returns zero results, THEN THE Admin_Panel SHALL display an empty state message indicating no users match the current criteria
8. WHERE a Support_Agent accesses the users page, THE Admin_Panel SHALL display the same listing in read-only mode, hiding all actions that modify user data (role assignment, account status changes, and account deletion) while retaining search and filter capabilities

### Requirement 2: User Detail and Edit

**User Story:** As an Admin, I want to view and edit user details, so that I can help users with account problems and manage their roles.

#### Acceptance Criteria

1. WHEN an Admin navigates to a user detail page, THE Admin_Panel SHALL display all user fields: username, email, phone, avatar, language, theme, notification preferences, global role, verified status, company roles, and creation date
2. WHEN an Admin changes a user's global role, THE Admin_Panel SHALL present a selector limited to the values USER, SUPPORT, and SUPERADMIN, call the updateGlobalRole mutation on selection, and display a dismissible success toast upon a successful response
3. WHEN an Admin views a user's company roles, THE Admin_Panel SHALL list all companies the user belongs to with their respective roles (COMPANY_ADMIN or MANAGER)
4. WHEN an Admin views a user detail page, THE Admin_Panel SHALL display the 10 most recent audit log entries for that user, ordered by creation date descending
5. IF the updateGlobalRole mutation returns an error, THEN THE Admin_Panel SHALL display the error message and revert the role selector to the previously confirmed value
6. WHERE a Support_Agent views a user detail page, THE Admin_Panel SHALL hide role modification controls and display the global role as read-only text
7. IF an Admin attempts to change their own global role, THEN THE Admin_Panel SHALL disable the role selector and display a message indicating that self-role modification is not permitted

### Requirement 3: User Creation

**User Story:** As an Admin, I want to create new user accounts from the backoffice, so that I can onboard users who need assistance with registration.

#### Acceptance Criteria

1. WHEN an Admin submits the create user form with valid data (email, username, password), THE Admin_Panel SHALL call the register mutation and display the created user's email, username, and creation timestamp
2. WHEN an Admin submits an email that already exists, THE Admin_Panel SHALL display a validation error indicating the email is taken
3. WHEN an Admin submits a username that already exists, THE Admin_Panel SHALL display a validation error indicating the username is taken
4. WHEN an Admin submits a password shorter than 8 characters or longer than 72 characters, or missing at least one uppercase letter, one lowercase letter, or one digit, THE Admin_Panel SHALL display a client-side validation error before submission
5. WHEN user creation succeeds, THE Admin_Panel SHALL navigate to the new user's detail page
6. IF the email field value does not match a valid email format, THEN THE Admin_Panel SHALL display a client-side validation error before submission
7. WHEN an Admin submits a username shorter than 3 characters or longer than 50 characters, THE Admin_Panel SHALL display a client-side validation error before submission
8. IF the register mutation returns a server error, THEN THE Admin_Panel SHALL display an error message indicating the operation failed and preserve the form data

### Requirement 4: Company Listing and Search

**User Story:** As an Admin, I want to list and search all companies, so that I can manage company accounts on the platform.

#### Acceptance Criteria

1. WHEN an Admin navigates to the companies page, THE Admin_Panel SHALL display a Data_Table of companies with columns: name (with logo), contact email, website, member count, and creation date, sorted by creation date descending
2. WHEN an Admin enters a search term, THE Admin_Panel SHALL filter companies by name using the backend search parameter with a debounce delay of 300 milliseconds
3. THE Admin_Panel SHALL use Cursor_Pagination with a page size of 20 companies per request
4. WHILE the pageInfo.hasNextPage field is true, THE Admin_Panel SHALL display a "Load More" button that fetches the next page using the endCursor
5. WHEN an Admin clicks a company row, THE Admin_Panel SHALL navigate to the company detail page
6. IF the companies query returns an error, THEN THE Admin_Panel SHALL display an error message and provide a retry action
7. WHERE a Support_Agent accesses the companies page, THE Admin_Panel SHALL display the same listing in read-only mode without company modification actions

### Requirement 5: Company Detail and Edit

**User Story:** As an Admin, I want to view and edit company details, so that I can manage companies and their members.

#### Acceptance Criteria

1. WHEN an Admin navigates to a company detail page, THE Admin_Panel SHALL display company fields: name, description, logo, contact email, website, settings (as formatted JSON), and creation date
2. WHEN an Admin edits company fields (name, description, contact email, website, settings) and submits, THE Admin_Panel SHALL call the updateCompany mutation and display a success notification
3. WHEN an Admin views a company detail page, THE Admin_Panel SHALL display a list of all company members with their roles (COMPANY_ADMIN, MANAGER), usernames, and join dates
4. WHEN an Admin removes a member from a company, THE Admin_Panel SHALL display a confirmation dialog before calling the removeManager mutation, and refresh the member list upon success
5. IF the updateCompany mutation returns an error, THEN THE Admin_Panel SHALL display the error message and preserve the form state with the Admin's unsaved edits
6. WHEN an Admin views a company detail page, THE Admin_Panel SHALL display the company's events with their titles, start dates, and visibility states (draft, published, archived), limited to the 20 most recent events
7. IF the company has no members or no events, THEN THE Admin_Panel SHALL display an empty state message indicating no members or no events exist

### Requirement 6: Company Creation

**User Story:** As an Admin, I want to create new companies from the backoffice, so that I can onboard organizations onto the platform.

#### Acceptance Criteria

1. WHEN an Admin submits the create company form with valid data (name between 2 and 100 characters, valid contact email), THE Admin_Panel SHALL call the createCompany mutation
2. WHEN company creation succeeds, THE Admin_Panel SHALL navigate to the new company's detail page
3. WHEN an Admin submits a company with a name shorter than 2 characters or empty, THE Admin_Panel SHALL display a client-side validation error indicating the minimum length requirement
4. WHEN an Admin submits a company with an invalid contact email format, THE Admin_Panel SHALL display a client-side validation error indicating the expected format
5. THE Admin_Panel SHALL allow setting an optional description (maximum 500 characters) and an optional website (validated as a URL format) during creation
6. IF the createCompany mutation returns an error, THEN THE Admin_Panel SHALL display the error message and preserve the form input state

### Requirement 7: Company Member Management

**User Story:** As an Admin, I want to manage company members and invite new managers, so that I can help companies with their team setup.

#### Acceptance Criteria

1. WHEN an Admin invites a manager to a company, THE Admin_Panel SHALL validate the email format and call the inviteManager mutation with the companyId, email, and role
2. WHEN an Admin selects a role for the invitation, THE Admin_Panel SHALL offer MANAGER and COMPANY_ADMIN as the only selectable options
3. WHEN the inviteManager mutation returns successfully, THE Admin_Panel SHALL display a success message containing the invited email address for at least 4 seconds
4. WHEN an Admin initiates removal of a member from a company, THE Admin_Panel SHALL display a confirmation dialog stating the member's username and company name before calling removeManager
5. IF the inviteManager mutation returns an error, THEN THE Admin_Panel SHALL display the error message returned by the mutation in the invitation form area
6. WHEN an Admin views company members, THE Admin_Panel SHALL display each member's username, email, role, and join date, sorted by join date descending
7. IF the Admin is viewing their own membership entry, THEN THE Admin_Panel SHALL hide the remove action for that entry
8. IF the company has no members assigned, THEN THE Admin_Panel SHALL display an empty state message indicating no managers are assigned

### Requirement 8: Event Listing and Search

**User Story:** As an Admin, I want to list and search all events across all companies, so that I can manage events platform-wide.

#### Acceptance Criteria

1. WHEN an Admin navigates to the events page, THE Admin_Panel SHALL display a Data_Table of events with columns: title, company name, venue, start date, visibility status, and ticket count, sorted by start date descending by default
2. WHEN an Admin enters a search term of at least 1 character, THE Admin_Panel SHALL filter events by title using the backend search parameter with a debounce delay of 300 milliseconds
3. WHEN an Admin selects a visibility filter, THE Admin_Panel SHALL display only events matching the selected visibility state (draft, published, archived), combined with any active search term
4. THE Admin_Panel SHALL use Cursor_Pagination with a page size of 20 events per request
5. WHEN an Admin clicks an event row, THE Admin_Panel SHALL navigate to the event detail page
6. THE Admin_Panel SHALL display a visibility badge (draft, published, archived) with a visually distinct color for each state
7. IF the events query returns no results, THEN THE Admin_Panel SHALL display an empty state message indicating no events match the current filters
8. IF the events query fails, THEN THE Admin_Panel SHALL display an error message indicating the data could not be loaded and provide a retry action

### Requirement 9: Event Detail and Edit

**User Story:** As an Admin, I want to view and edit event details, so that I can manage events and help companies with event configuration.

#### Acceptance Criteria

1. WHEN an Admin navigates to an event detail page, THE Admin_Panel SHALL display all event fields: title, description, category, tags, start date, end date, venue, visibility, and company
2. WHEN an Admin edits event fields and submits, THE Admin_Panel SHALL call the updateEvent mutation and display a success notification for 5 seconds
3. WHEN an Admin publishes a draft event, THE Admin_Panel SHALL display a confirmation dialog, call the publishEvent mutation upon confirmation, and update the visibility badge to "published"
4. WHEN an Admin archives a published event, THE Admin_Panel SHALL display a confirmation dialog, call the archiveEvent mutation upon confirmation, and update the visibility badge to "archived"
5. IF the updateEvent mutation returns an error, THEN THE Admin_Panel SHALL display the error message and preserve the form state
6. IF the publishEvent or archiveEvent mutation returns an error, THEN THE Admin_Panel SHALL display the error message and retain the current visibility state
7. WHEN an Admin views an event detail page, THE Admin_Panel SHALL display the event's ticket types showing: name, price, total quantity, sold count, and remaining count
8. WHILE an event is in published state, THE Admin_Panel SHALL hide the publish action and display only the archive action
9. WHILE an event is in archived state, THE Admin_Panel SHALL hide both the publish and archive actions

### Requirement 10: Event Creation

**User Story:** As an Admin, I want to create events from the backoffice, so that I can help companies set up their events.

#### Acceptance Criteria

1. WHEN an Admin submits the create event form with valid data (title, start date, end date, company, venue), THE Admin_Panel SHALL call the createEvent mutation
2. WHEN event creation succeeds, THE Admin_Panel SHALL navigate to the new event's detail page
3. WHEN an Admin submits an event where start date is after end date, THE Admin_Panel SHALL display a client-side validation error indicating the date conflict
4. THE Admin_Panel SHALL provide a company selector populated with all companies to choose which company owns the event
5. WHILE no company is selected, THE Admin_Panel SHALL disable the venue selector and display a prompt to select a company first
6. WHEN a company is selected, THE Admin_Panel SHALL populate the venue selector with only venues belonging to that company
7. WHEN an Admin submits an event without required fields (title, start date, end date, company, venue), THE Admin_Panel SHALL display client-side validation errors for each missing field
8. IF the createEvent mutation returns an error, THEN THE Admin_Panel SHALL display the error message and preserve the form state
9. THE Admin_Panel SHALL limit the event title field to 200 characters

### Requirement 11: Ticket Type Management

**User Story:** As an Admin, I want to manage ticket types for events, so that I can help companies configure their ticket offerings.

#### Acceptance Criteria

1. WHEN an Admin views an event's ticket types, THE Admin_Panel SHALL display a list with: name, price (formatted from cents with currency), quantity, sold count, and sale window (sale start date and sale end date)
2. WHEN an Admin submits the create ticket type form with valid data (name, price, currency, quantity, and optional sale start/sale end dates), THE Admin_Panel SHALL call the createTicketType mutation with the event ID and ticket type input and display the new ticket type in the list
3. WHEN an Admin edits a ticket type and submits valid changes, THE Admin_Panel SHALL call the updateTicketType mutation and display a success confirmation
4. WHEN an Admin deletes a ticket type, THE Admin_Panel SHALL display a confirmation dialog before calling deleteTicketType
5. IF a ticket type has a sold count greater than zero, THEN THE Admin_Panel SHALL disable the delete action and display a message indicating that ticket types with sold tickets cannot be deleted
6. THE Admin_Panel SHALL validate that ticket name is between 1 and 255 characters, price is a non-negative integer (cents), quantity is a positive integer, currency is one of EUR, USD, or GBP, and if both sale start and sale end are provided then sale start is before sale end
7. IF the createTicketType, updateTicketType, or deleteTicketType mutation returns an error, THEN THE Admin_Panel SHALL display the error message and preserve the current form state

### Requirement 12: Ticket and Order Viewing

**User Story:** As an Admin, I want to view tickets and orders for events, so that I can help users with ticket issues and monitor sales.

#### Acceptance Criteria

1. WHEN an Admin views an event's tickets section, THE Admin_Panel SHALL display a paginated list of orders using Cursor_Pagination (page size 20) with columns: buyer email, ticket type name, quantity, order status (pending, paid, failed, refunded, expired), and purchase date
2. WHEN an Admin views a specific ticket, THE Admin_Panel SHALL display: ticket ID, QR hash (first 8 characters), status (pending, active, used, cancelled, refunded), scan history entries, and owner information (username and email)
3. WHEN an Admin cancels a ticket, THE Admin_Panel SHALL display a confirmation dialog before calling the cancelTicket mutation, and display a success notification upon completion
4. IF the cancelTicket mutation returns an error (ticket not found, already used, or unauthorized), THEN THE Admin_Panel SHALL display the error message and leave the ticket status unchanged
5. WHEN an Admin views ticket scan history, THE Admin_Panel SHALL display each scan attempt with: timestamp, device ID, scan method, and result (valid, already_used, invalid, not_in_cache, conflict)
6. THE Admin_Panel SHALL display aggregate ticket statistics per event: total sold, total revenue (formatted in the ticket currency), and tickets remaining

### Requirement 13: Venue Management

**User Story:** As an Admin, I want to manage venues from the backoffice, so that I can help companies with venue configuration.

#### Acceptance Criteria

1. WHEN an Admin navigates to a company's venues section, THE Admin_Panel SHALL display a paginated list of venues with: name, address, capacity, and layout type, ordered alphabetically by name
2. WHEN an Admin submits the create venue form with valid data, THE Admin_Panel SHALL call the createVenue mutation with the company ID and venue fields (name, address, capacity, layout type) and display a success notification upon completion
3. WHEN an Admin submits the edit venue form with valid data, THE Admin_Panel SHALL call the updateVenue mutation and display a success notification upon completion
4. IF the createVenue or updateVenue mutation returns an error, THEN THE Admin_Panel SHALL display an error notification indicating the failure reason and preserve the form data
5. THE Admin_Panel SHALL validate required venue fields on the client side before submission: name (non-empty, maximum 200 characters), address (non-empty, maximum 500 characters), and capacity (integer between 1 and 500,000)
6. THE Admin_Panel SHALL display venue layout type options: general_admission, seated, mixed
7. IF an Admin submits a venue with a capacity less than 1 or greater than 500,000, THEN THE Admin_Panel SHALL display a validation error indicating the allowed range

### Requirement 14: Audit Log Viewing

**User Story:** As an Admin, I want to view audit logs, so that I can track administrative actions and investigate issues.

#### Acceptance Criteria

1. WHEN an Admin navigates to the audit logs page, THE Admin_Panel SHALL display a table of audit entries with columns: timestamp, user, action, resource type, resource ID, and a metadata preview, sorted by timestamp descending (most recent first)
2. WHEN an Admin applies one or more filters (user, action type, date range), THE Admin_Panel SHALL display only audit entries matching all active filter criteria simultaneously
3. WHEN an Admin filters by action type, THE Admin_Panel SHALL present a selectable list of known action types: user_created, role_changed, company_created, event_published, account_deleted, and any other action values present in the system
4. WHEN an Admin filters by date range, THE Admin_Panel SHALL validate that the start date is not after the end date and display a validation error if the constraint is violated
5. THE Admin_Panel SHALL use offset pagination for audit logs with a page size of 50 entries, displaying the total count of matching entries and navigation to load additional pages
6. WHEN an Admin clicks an audit entry, THE Admin_Panel SHALL expand the entry to show the full metadata object rendered in formatted JSON
7. IF the audit logs query returns zero results, THEN THE Admin_Panel SHALL display an empty state message indicating no entries match the current filters
8. WHERE a Support_Agent accesses the audit logs page, THE Admin_Panel SHALL display the same listing and filters in read-only mode
9. IF the audit logs query fails, THEN THE Admin_Panel SHALL display an error message indicating the data could not be loaded and offer a retry action

### Requirement 15: Dashboard and Platform Statistics

**User Story:** As an Admin, I want to see platform statistics on the dashboard, so that I can monitor platform health and usage.

#### Acceptance Criteria

1. WHEN an Admin navigates to the dashboard, THE Admin_Panel SHALL display platform statistics: total users, total companies, total events, and total tickets sold
2. WHEN an Admin navigates to the dashboard, THE Admin_Panel SHALL display recent activity showing the 5 most recent entries for each category: latest user registrations, latest events created, and latest orders
3. WHEN an Admin navigates to the dashboard, THE Admin_Panel SHALL fetch fresh statistics from the backend via GraphQL on each page load
4. WHEN an Admin views the dashboard, THE Admin_Panel SHALL display system health status for API, database, Redis, and Meilisearch, each shown as one of three states: operational, degraded, or down
5. IF a health check request for a service fails or times out after 5 seconds, THEN THE Admin_Panel SHALL display that service status as "down"
6. THE Admin_Panel SHALL display each statistic in a visual card showing the current count and a trend indicator representing the percentage change compared to the previous 30-day period, with an upward arrow for positive change and a downward arrow for negative change

### Requirement 16: Bulk Actions

**User Story:** As an Admin, I want to perform bulk actions on multiple entities, so that I can manage the platform efficiently.

#### Acceptance Criteria

1. WHEN an Admin selects one or more users, THE Admin_Panel SHALL display a bulk actions toolbar with available actions: export CSV, assign role
2. WHEN an Admin selects one or more events, THE Admin_Panel SHALL display a bulk actions toolbar with available actions: export CSV, publish, archive
3. WHEN an Admin exports selected entities to CSV, THE Admin_Panel SHALL generate and download a CSV file with the entity data as defined in Requirement 22
4. WHEN an Admin initiates a bulk role assignment or bulk visibility change (publish, archive), THE Admin_Panel SHALL display a confirmation dialog indicating the number of affected entities and the action to be performed before executing
5. WHEN an Admin confirms a bulk role assignment, THE Admin_Panel SHALL call the updateGlobalRole mutation for each selected user and retain successful changes even if some mutations fail
6. WHEN a bulk action completes, THE Admin_Panel SHALL display a summary showing the count of successes, count of failures, and the identifiers (username or event title) of any failed entities
7. THE Admin_Panel SHALL allow selecting all visible entities on the current page with a "select all" checkbox
8. WHEN a bulk action completes successfully or with partial failures, THE Admin_Panel SHALL clear the current selection and hide the bulk actions toolbar

### Requirement 17: Navigation and Layout

**User Story:** As an Admin, I want clear navigation between all management sections, so that I can access any part of the platform quickly.

#### Acceptance Criteria

1. THE Admin_Panel SHALL display a sidebar with navigation links to: Dashboard, Users, Companies, Events, and Audit Logs
2. THE Admin_Panel SHALL visually distinguish the currently active navigation item from inactive items using a different background color or border indicator
3. THE Admin_Panel SHALL display the logged-in user's email and role in the sidebar footer
4. WHEN an Admin clicks the logout button in the sidebar, THE Admin_Panel SHALL invalidate the current session and redirect the user to the login page
5. WHEN an Admin clicks a navigation item, THE Admin_Panel SHALL navigate to the corresponding page without full page reload
6. THE Admin_Panel SHALL render all navigation labels, headings, and static UI text in the user's selected language (Spanish or English) using next-intl
7. THE Admin_Panel SHALL provide a language switcher control that allows the user to change between Spanish and English, applying the change immediately without page reload

### Requirement 18: Authentication and Authorization

**User Story:** As a platform operator, I want the backoffice to be restricted to authorized personnel, so that sensitive data is protected.

#### Acceptance Criteria

1. WHEN a user without a valid access token or refresh token accesses the Admin_Panel, THE Backoffice SHALL redirect to the login page before rendering any protected content
2. WHEN a user with USER or MANAGER role attempts to access the Admin_Panel, THE Backoffice SHALL redirect to an unauthorized page displaying a message indicating insufficient permissions
3. THE Backoffice SHALL store the refresh token in an httpOnly, Secure, SameSite=Strict cookie named `zeny_backoffice_refresh_token` with path scoped to the backoffice root
4. WHEN the access token expires and a valid refresh token exists, THE Backoffice SHALL obtain a new access token without requiring user interaction and retry the original request within 5 seconds
5. IF the refresh token is expired or invalid, THEN THE Backoffice SHALL clear all stored authentication state and redirect to the login page
6. THE Backoffice SHALL restrict access to users with SUPERADMIN or SUPPORT global roles
7. IF a token refresh request fails due to network unavailability, THEN THE Backoffice SHALL retry the refresh up to 3 times with 1-second intervals before redirecting to the login page

### Requirement 19: Error Handling and Loading States

**User Story:** As an Admin, I want clear feedback on loading states and errors, so that I know the current state of my actions.

#### Acceptance Criteria

1. WHILE data is loading, THE Admin_Panel SHALL display skeleton placeholders or loading indicators in place of the content area
2. WHEN a GraphQL query returns an error, THE Admin_Panel SHALL display the error message in a visually distinct error container that remains visible until the admin dismisses it or navigates away
3. WHEN a mutation succeeds, THE Admin_Panel SHALL display a success notification that auto-dismisses after 5 seconds or can be manually dismissed by the admin
4. WHEN a mutation fails, THE Admin_Panel SHALL display the error message in a visually distinct error container and preserve all current form field values
5. WHEN a network error occurs, THE Admin_Panel SHALL display a connection error message with a manual retry button that re-executes the failed operation
6. WHILE a mutation is in progress, THE Admin_Panel SHALL disable the form submit button that triggered the mutation to prevent duplicate submissions
7. IF a loading state persists for more than 30 seconds without a response, THEN THE Admin_Panel SHALL display a timeout error message with a retry option

### Requirement 20: Responsive Design and Accessibility

**User Story:** As an Admin, I want the backoffice to be usable on different screen sizes and accessible, so that I can work from any device.

#### Acceptance Criteria

1. THE Admin_Panel SHALL render all content and interactive elements without horizontal scrolling on screens 1024px wide and above
2. THE Admin_Panel SHALL use semantic HTML elements for all interactive components
3. THE Admin_Panel SHALL provide aria-labels for all interactive elements that lack a visible text label, including icon-only buttons
4. THE Admin_Panel SHALL support keyboard navigation such that all interactive elements are reachable via Tab key, activatable via Enter or Space key, and dismissible (for overlays and dropdowns) via Escape key
5. THE Admin_Panel SHALL maintain a minimum color contrast ratio of 4.5:1 for normal text (below 18pt regular or 14pt bold) and 3:1 for large text (18pt regular or 14pt bold and above)
6. THE Admin_Panel SHALL display focus indicators with a minimum thickness of 2px and a contrast ratio of at least 3:1 against adjacent background colors on all interactive elements
7. WHEN the operating system or browser has a reduced-motion preference enabled, THE Admin_Panel SHALL disable non-essential animations and transitions

### Requirement 21: Scanner Token Management

**User Story:** As an Admin, I want to manage scanner tokens for events, so that I can help companies set up their scanning devices.

#### Acceptance Criteria

1. WHEN an Admin views an event's scanner tokens, THE Admin_Panel SHALL display a list with: token label, status (active, expired, revoked), device info, creation date, and validity window (valid_from, valid_until)
2. WHEN an Admin creates a scanner token, THE Admin_Panel SHALL require a label (max 50 characters) and a validity window (valid_from, valid_until), call the createScannerToken mutation, and display the generated token value exactly once with a copy-to-clipboard action
3. IF the createScannerToken mutation returns an error, THEN THE Admin_Panel SHALL display an error message indicating the failure reason without navigating away from the creation form
4. WHEN an Admin revokes a scanner token, THE Admin_Panel SHALL display a confirmation dialog before calling revokeScannerToken
5. WHEN a scanner token is revoked, THE Admin_Panel SHALL update the token status in the list without requiring a page refresh
6. THE Admin_Panel SHALL display the total number of active scanner tokens per event
7. WHEN an event has no scanner tokens, THE Admin_Panel SHALL display an empty state indicating no tokens exist and offering a creation action

### Requirement 22: CSV Export

**User Story:** As an Admin, I want to export data to CSV, so that I can analyze platform data in external tools.

#### Acceptance Criteria

1. WHEN an Admin exports users to CSV, THE Admin_Panel SHALL include columns: username, email, role, verified status, and join date
2. WHEN an Admin exports events to CSV, THE Admin_Panel SHALL include columns: title, company, venue, start date, visibility, and ticket count
3. WHEN an Admin exports companies to CSV, THE Admin_Panel SHALL include columns: name, contact email, website, member count, and creation date
4. THE Admin_Panel SHALL generate the CSV file client-side from the currently loaded data, exporting all loaded rows when no rows are selected, or only the selected rows when a selection exists
5. THE Admin_Panel SHALL name exported files with the entity type and current date in the format `{entity}-export-YYYY-MM-DD.csv` (e.g., `users-export-2024-01-15.csv`)
6. THE Admin_Panel SHALL encode CSV files as UTF-8 with BOM, use commas as delimiters, and enclose field values containing commas, double quotes, or newlines in double quotes per RFC 4180
7. IF no data is loaded when an Admin initiates a CSV export, THEN THE Admin_Panel SHALL disable the export action and display a message indicating no data is available to export
8. THE Admin_Panel SHALL limit client-side CSV export to a maximum of 10,000 rows and display a message indicating the limit when the loaded data exceeds this threshold
