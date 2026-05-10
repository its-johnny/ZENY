# Requirements Document: Core Platform Foundation

## Introduction

The Core Platform Foundation establishes the essential infrastructure for ZENY, a cloud-based SaaS ticketing platform. This foundation provides authentication, authorization, multi-tenancy, user management, company management, basic event CRUD, API infrastructure, security foundations, and development tooling that all other ZENY features depend on.

ZENY consists of a consumer mobile app (iOS/Android via Expo), a manager/scanner mobile app, a web platform (Next.js), an internal backoffice, and a backend API (Elixir/Phoenix with GraphQL). The platform is designed to handle 50,000 concurrent users during ticket drops with API response times under 300ms (p99).

## Glossary

- **API**: The backend GraphQL and REST API built with Elixir/Phoenix
- **User**: An individual with an account in the ZENY system
- **Company**: A tenant organization that creates and manages events
- **Manager**: A user with elevated permissions within a company context
- **SUPERADMIN**: Global role with full system access
- **SUPPORT**: Global role for customer support operations
- **COMPANY_ADMIN**: Company-scoped role with full company management permissions
- **Access_Token**: Short-lived JWT (15 minutes) for API authentication
- **Refresh_Token**: Long-lived token (7 days) for obtaining new access tokens
- **Event**: A ticketed occurrence managed by a company
- **Venue**: A physical or virtual location where events occur
- **Consumer_App**: The ZENY mobile application for end users
- **Manager_App**: The ZENY Manager mobile application for event managers
- **Web_Platform**: The Next.js web application at zeny.es
- **Backoffice**: Internal administration interface at backoffice.zeny.es
- **Session**: An authenticated user connection to the system
- **OTP**: One-Time Password for phone verification
- **TOTP**: Time-based One-Time Password for 2FA
- **RBAC**: Role-Based Access Control system
- **Audit_Log**: Immutable record of system actions for compliance


## Requirements

### Requirement 1: User Registration

**User Story:** As a new user, I want to register for a ZENY account, so that I can access the platform.

#### Acceptance Criteria

1. WHEN a user submits valid registration data (email, password, username), THE API SHALL create a new user account
2. WHEN a user submits a password, THE API SHALL hash it using bcrypt with cost factor 12 or higher
3. WHEN a user submits an email that already exists, THE API SHALL return an error indicating the email is taken
4. WHEN a user submits a username that already exists, THE API SHALL return an error indicating the username is taken
5. WHEN a user submits an invalid email format, THE API SHALL return a validation error
6. WHEN a user submits a password shorter than 8 characters, THE API SHALL return a validation error
7. WHEN registration succeeds, THE API SHALL return an Access_Token and Refresh_Token pair
8. THE API SHALL support OAuth2 registration via Google and Apple Sign-In providers

### Requirement 2: User Authentication

**User Story:** As a registered user, I want to log in to my account, so that I can access protected features.

#### Acceptance Criteria

1. WHEN a user submits valid credentials (email and password), THE API SHALL return an Access_Token and Refresh_Token pair
2. WHEN a user submits invalid credentials, THE API SHALL return an authentication error
3. WHEN a user fails authentication 5 times within 15 minutes, THE API SHALL lock the account and require CAPTCHA verification
4. WHEN a user successfully authenticates via OAuth2, THE API SHALL return an Access_Token and Refresh_Token pair
5. THE Access_Token SHALL expire after 15 minutes
6. THE Refresh_Token SHALL expire after 7 days
7. THE API SHALL sign tokens using RS256 asymmetric encryption
8. WHEN a user authenticates, THE API SHALL create a Session record with device information

### Requirement 3: Token Refresh

**User Story:** As an authenticated user, I want my session to continue seamlessly, so that I don't have to log in repeatedly.

#### Acceptance Criteria

1. WHEN a user submits a valid Refresh_Token, THE API SHALL return a new Access_Token and Refresh_Token pair
2. WHEN a user submits an expired Refresh_Token, THE API SHALL return an authentication error
3. WHEN a user submits an invalid Refresh_Token, THE API SHALL return an authentication error
4. WHEN a new Refresh_Token is issued, THE API SHALL invalidate the previous Refresh_Token
5. THE API SHALL store active Refresh_Tokens in the database with expiration timestamps


### Requirement 4: Password Reset

**User Story:** As a user who forgot my password, I want to reset it securely, so that I can regain access to my account.

#### Acceptance Criteria

1. WHEN a user requests a password reset, THE API SHALL send a secure reset token to the user's email
2. THE reset token SHALL expire after 1 hour
3. WHEN a user submits a valid reset token with a new password, THE API SHALL update the password
4. WHEN a user submits an expired reset token, THE API SHALL return an error
5. WHEN a password reset succeeds, THE API SHALL invalidate all existing Refresh_Tokens for that user
6. THE API SHALL rate-limit password reset requests to 3 per hour per email address

### Requirement 5: Two-Factor Authentication

**User Story:** As a manager or admin, I want to enable 2FA on my account, so that my account is more secure.

#### Acceptance Criteria

1. WHERE a user has manager or admin privileges, THE API SHALL allow enabling TOTP-based 2FA
2. WHEN a user enables 2FA, THE API SHALL generate a TOTP secret and return a QR code
3. WHEN a user with 2FA enabled authenticates, THE API SHALL require a valid TOTP code before issuing tokens
4. WHEN a user submits an invalid TOTP code, THE API SHALL return an authentication error
5. WHEN a user disables 2FA, THE API SHALL require current password confirmation
6. THE API SHALL provide backup codes during 2FA setup for account recovery

### Requirement 6: Phone Verification

**User Story:** As a user, I want to verify my phone number, so that I can receive SMS notifications and enhance account security.

#### Acceptance Criteria

1. WHEN a user submits a phone number for verification, THE API SHALL send an OTP via SMS
2. THE OTP SHALL expire after 10 minutes
3. WHEN a user submits a valid OTP, THE API SHALL mark the phone number as verified
4. WHEN a user submits an invalid OTP, THE API SHALL return a verification error
5. WHEN a user requests OTP 3 times within 5 minutes, THE API SHALL rate-limit further requests for 15 minutes
6. THE API SHALL integrate with Twilio or Vonage for SMS delivery
7. THE API SHALL support international phone number formats


### Requirement 7: Role-Based Access Control

**User Story:** As a system administrator, I want to assign roles to users, so that I can control access to different features.

#### Acceptance Criteria

1. THE API SHALL support global roles: SUPERADMIN, SUPPORT, and USER
2. THE API SHALL support company-scoped roles: COMPANY_ADMIN and MANAGER
3. WHEN a user is assigned a role, THE API SHALL store the role assignment in the database
4. WHEN a user has multiple roles across different companies, THE API SHALL maintain separate role assignments per company
5. THE API SHALL enforce role hierarchy where SUPERADMIN has all permissions
6. WHEN a user attempts an action, THE API SHALL verify the user has the required role or permission
7. THE API SHALL deny access when a user lacks required permissions

### Requirement 8: User Profile Management

**User Story:** As a user, I want to manage my profile information, so that I can keep my account details current.

#### Acceptance Criteria

1. WHEN a user updates their username, THE API SHALL validate uniqueness and update the profile
2. WHEN a user updates their email, THE API SHALL require email verification before applying the change
3. WHEN a user uploads an avatar, THE API SHALL validate file type (JPEG, PNG, WebP) and size (max 5MB)
4. THE API SHALL store user preferences: language (ES or EN), theme (dark or light), notification settings
5. WHEN a user updates their phone number, THE API SHALL require OTP verification
6. THE API SHALL allow users to view their active sessions and device information
7. WHEN a user revokes a session, THE API SHALL invalidate the associated Refresh_Token

### Requirement 9: Account Deletion and Data Export

**User Story:** As a user, I want to delete my account or export my data, so that I can exercise my GDPR rights.

#### Acceptance Criteria

1. WHEN a user requests data export, THE API SHALL generate a JSON file containing all user data
2. THE data export SHALL complete within 48 hours
3. WHEN a user requests account deletion, THE API SHALL require password confirmation
4. WHEN account deletion is confirmed, THE API SHALL anonymize user data while preserving audit logs
5. THE API SHALL retain audit logs for 7 years for compliance purposes
6. WHEN a user has active tickets or pending transactions, THE API SHALL prevent immediate deletion and notify the user
7. THE API SHALL send a confirmation email before finalizing account deletion


### Requirement 10: Company Creation and Management

**User Story:** As a user, I want to create a company, so that I can manage events on the platform.

#### Acceptance Criteria

1. WHEN a user creates a company, THE API SHALL create a company record and assign the user as COMPANY_ADMIN
2. WHEN a company is created, THE API SHALL validate required fields: name, contact email
3. WHEN a user updates company information, THE API SHALL verify the user has COMPANY_ADMIN role for that company
4. THE API SHALL allow storing company profile data: name, description, logo, contact info, website
5. WHEN a user uploads a company logo, THE API SHALL validate file type (JPEG, PNG, SVG, WebP) and size (max 10MB)
6. THE API SHALL support company-level settings and configuration storage
7. WHEN a company is created, THE API SHALL generate a unique company identifier

### Requirement 11: Manager Invitation and Multi-Tenancy

**User Story:** As a company admin, I want to invite managers to my company, so that they can help manage events.

#### Acceptance Criteria

1. WHEN a COMPANY_ADMIN invites a manager, THE API SHALL send an invitation email with a secure token
2. THE invitation token SHALL expire after 7 days
3. WHEN a user accepts an invitation, THE API SHALL create a role assignment linking the user to the company with MANAGER role
4. WHEN a user already has an account, THE invitation SHALL add the company role to their existing account
5. WHEN a user does not have an account, THE invitation SHALL allow registration with the role pre-assigned
6. THE API SHALL allow a user to belong to multiple companies with different roles
7. WHEN a COMPANY_ADMIN removes a manager, THE API SHALL revoke the role assignment for that company only

### Requirement 12: Event Creation

**User Story:** As a company manager, I want to create events, so that I can sell tickets.

#### Acceptance Criteria

1. WHEN a user with MANAGER or COMPANY_ADMIN role creates an event, THE API SHALL create an event record linked to their company
2. THE API SHALL validate required event fields: title, start date, end date, venue
3. WHEN an event start date is after the end date, THE API SHALL return a validation error
4. THE API SHALL store event data: title, description, category, tags, dates, venue reference
5. WHEN an event is created, THE API SHALL set initial visibility to draft
6. THE API SHALL support event categories for classification
7. THE API SHALL support multiple tags per event for discovery


### Requirement 13: Event Visibility Management

**User Story:** As a company manager, I want to control event visibility, so that I can publish events when ready.

#### Acceptance Criteria

1. THE API SHALL support event visibility states: draft, published, archived
2. WHEN an event is in draft state, THE API SHALL hide it from public listings
3. WHEN a manager publishes an event, THE API SHALL change visibility to published and make it discoverable
4. WHEN a manager archives an event, THE API SHALL change visibility to archived and remove it from active listings
5. WHEN a user without MANAGER or COMPANY_ADMIN role attempts to change visibility, THE API SHALL deny the request
6. THE API SHALL allow managers to view all events for their company regardless of visibility
7. THE API SHALL record visibility changes in the Audit_Log

### Requirement 14: Venue Management

**User Story:** As a company manager, I want to create and manage venues, so that I can associate them with events.

#### Acceptance Criteria

1. WHEN a manager creates a venue, THE API SHALL store venue data: name, address, capacity, layout type
2. THE API SHALL validate required venue fields: name, address
3. WHEN a venue capacity is specified, THE API SHALL validate it is a positive integer
4. THE API SHALL support venue layout types: general_admission, seated, mixed
5. WHEN a manager updates a venue, THE API SHALL verify they have permission for the associated company
6. THE API SHALL allow venues to be reused across multiple events
7. THE API SHALL support storing venue coordinates for map display

### Requirement 15: Event Listing and Search

**User Story:** As a user, I want to browse and search events, so that I can discover events to attend.

#### Acceptance Criteria

1. WHEN a user requests event listings, THE API SHALL return only published events
2. THE API SHALL support filtering events by category, date range, and venue
3. THE API SHALL support searching events by title and description
4. THE API SHALL return event results sorted by relevance or date
5. THE API SHALL paginate event listings with configurable page size
6. WHERE a user is authenticated as a manager, THE API SHALL allow viewing draft events for their companies
7. THE API SHALL return event data including title, description, dates, venue, and company information


### Requirement 16: GraphQL API Security

**User Story:** As a platform operator, I want the GraphQL API to be secure, so that the system is protected from attacks.

#### Acceptance Criteria

1. WHEN the API is running in production, THE API SHALL disable GraphQL introspection
2. THE API SHALL limit GraphQL query depth to 10 levels maximum
3. THE API SHALL limit GraphQL query complexity using a cost-based system
4. WHEN a query exceeds complexity limits, THE API SHALL return an error
5. THE API SHALL validate all input data using schema validation
6. THE API SHALL sanitize string inputs to prevent injection attacks
7. THE API SHALL require authentication for all mutations except registration and login

### Requirement 17: API Rate Limiting

**User Story:** As a platform operator, I want to rate-limit API requests, so that the system remains available under load.

#### Acceptance Criteria

1. THE API SHALL enforce per-IP rate limits of 100 requests per minute for unauthenticated requests
2. THE API SHALL enforce per-user rate limits of 1000 requests per minute for authenticated requests
3. WHEN a rate limit is exceeded, THE API SHALL return HTTP 429 status with retry-after header
4. THE API SHALL apply stricter rate limits to authentication endpoints: 5 attempts per 15 minutes
5. THE API SHALL apply stricter rate limits to password reset endpoints: 3 attempts per hour
6. THE API SHALL use Redis for distributed rate limiting across API instances
7. WHERE a user is a SUPERADMIN, THE API SHALL apply higher rate limits

### Requirement 18: API Authentication and Authorization

**User Story:** As a developer, I want API requests to be authenticated and authorized, so that only permitted actions are allowed.

#### Acceptance Criteria

1. WHEN a request includes a valid Access_Token, THE API SHALL authenticate the user
2. WHEN a request includes an expired Access_Token, THE API SHALL return HTTP 401 status
3. WHEN a request includes an invalid Access_Token, THE API SHALL return HTTP 401 status
4. WHEN an authenticated request attempts an unauthorized action, THE API SHALL return HTTP 403 status
5. THE API SHALL extract user identity and roles from the Access_Token
6. THE API SHALL support service-to-service authentication using separate API keys
7. THE API SHALL log all authentication failures for security monitoring


### Requirement 19: REST API for Webhooks

**User Story:** As an external service, I want to send webhook events to ZENY, so that I can integrate with the platform.

#### Acceptance Criteria

1. THE API SHALL provide REST endpoints for webhook reception
2. WHEN a webhook is received, THE API SHALL verify the signature using the provider's secret
3. WHEN a webhook signature is invalid, THE API SHALL return HTTP 401 status
4. THE API SHALL process webhooks asynchronously using Oban job queue
5. WHEN webhook processing fails, THE API SHALL retry with exponential backoff
6. THE API SHALL log all webhook events for debugging and audit purposes
7. THE API SHALL support webhooks from payment providers (Stripe, Redsys, PayPal, Revolut Pay, Google Pay, Apple Pay)

### Requirement 20: Error Handling and Logging

**User Story:** As a developer, I want comprehensive error handling and logging, so that I can debug issues effectively.

#### Acceptance Criteria

1. WHEN an error occurs, THE API SHALL return a structured error response with error code and message
2. THE API SHALL log all errors with stack traces and request context
3. THE API SHALL distinguish between client errors (4xx) and server errors (5xx)
4. WHEN a validation error occurs, THE API SHALL return detailed field-level error messages
5. THE API SHALL log all API requests with method, path, user ID, and response time
6. THE API SHALL integrate with error tracking service for production monitoring
7. THE API SHALL sanitize sensitive data (passwords, tokens) from logs

### Requirement 21: Database Schema and Migrations

**User Story:** As a developer, I want a well-structured database schema, so that data is organized and maintainable.

#### Acceptance Criteria

1. THE API SHALL use Ecto migrations for all schema changes
2. THE API SHALL maintain a users table with fields: id, email, username, password_hash, phone, avatar_url, verified_at, created_at, updated_at
3. THE API SHALL maintain a companies table with fields: id, name, description, logo_url, contact_email, website, created_at, updated_at
4. THE API SHALL maintain a user_company_roles table with fields: id, user_id, company_id, role, created_at
5. THE API SHALL maintain an events table with fields: id, company_id, venue_id, title, description, category, start_date, end_date, visibility, created_at, updated_at
6. THE API SHALL maintain a venues table with fields: id, name, address, capacity, layout_type, latitude, longitude, created_at, updated_at
7. THE API SHALL maintain a refresh_tokens table with fields: id, user_id, token_hash, device_info, expires_at, created_at
8. THE API SHALL maintain an audit_logs table with fields: id, user_id, action, resource_type, resource_id, metadata, created_at
9. THE API SHALL use foreign key constraints to maintain referential integrity
10. THE API SHALL use database indexes on frequently queried fields


### Requirement 22: SQL Injection Prevention

**User Story:** As a security engineer, I want the system to prevent SQL injection attacks, so that the database remains secure.

#### Acceptance Criteria

1. THE API SHALL use parameterized queries for all database operations
2. THE API SHALL use Ecto changesets for all data validation and insertion
3. THE API SHALL reject raw SQL queries in application code except for approved migrations
4. WHEN user input is used in queries, THE API SHALL validate and sanitize the input
5. THE API SHALL use Ecto's query composition to build dynamic queries safely
6. THE API SHALL enable database query logging in development for security review
7. THE API SHALL conduct regular security audits of database access patterns

### Requirement 23: XSS Protection

**User Story:** As a security engineer, I want the system to prevent XSS attacks, so that users are protected from malicious scripts.

#### Acceptance Criteria

1. THE API SHALL set Content-Security-Policy headers on all responses
2. THE Web_Platform SHALL escape all user-generated content before rendering
3. THE Web_Platform SHALL sanitize HTML input using a whitelist-based sanitizer
4. THE API SHALL validate that uploaded files are not executable scripts
5. THE Web_Platform SHALL set X-Content-Type-Options: nosniff header
6. THE Web_Platform SHALL set X-Frame-Options: DENY header
7. THE API SHALL reject requests containing suspicious script patterns

### Requirement 24: CSRF Protection

**User Story:** As a security engineer, I want the system to prevent CSRF attacks, so that user actions cannot be forged.

#### Acceptance Criteria

1. THE Web_Platform SHALL use SameSite=Strict or SameSite=Lax cookies for session management
2. THE Web_Platform SHALL include CSRF tokens in all state-changing forms
3. WHEN a form is submitted, THE API SHALL verify the CSRF token matches the session
4. WHEN a CSRF token is invalid, THE API SHALL return HTTP 403 status
5. THE API SHALL generate unique CSRF tokens per session
6. THE API SHALL reject requests with missing CSRF tokens for state-changing operations
7. THE Mobile apps SHALL use token-based authentication which is not vulnerable to CSRF


### Requirement 25: HTTPS and Transport Security

**User Story:** As a security engineer, I want all communications to be encrypted, so that data in transit is protected.

#### Acceptance Criteria

1. THE API SHALL accept only HTTPS connections in production
2. THE API SHALL redirect HTTP requests to HTTPS
3. THE API SHALL set Strict-Transport-Security header with max-age of 31536000 seconds
4. THE API SHALL use TLS 1.2 or higher for all connections
5. THE API SHALL disable weak cipher suites
6. THE API SHALL use valid SSL certificates from a trusted certificate authority
7. THE API SHALL renew SSL certificates before expiration

### Requirement 26: Anti-Scraping Protection

**User Story:** As a platform operator, I want to prevent automated scraping, so that the system is not abused.

#### Acceptance Criteria

1. THE API SHALL include honeypot fields in registration forms
2. WHEN a honeypot field is filled, THE API SHALL reject the request silently
3. THE API SHALL validate User-Agent headers and reject suspicious patterns
4. THE API SHALL implement rate limiting to prevent bulk data extraction
5. THE API SHALL require authentication for detailed event information
6. THE API SHALL monitor for suspicious access patterns and trigger alerts
7. WHERE scraping is detected, THE API SHALL temporarily block the offending IP address

### Requirement 27: Audit Logging

**User Story:** As a compliance officer, I want all sensitive actions logged, so that we can meet regulatory requirements.

#### Acceptance Criteria

1. WHEN a user performs a sensitive action, THE API SHALL create an Audit_Log entry
2. THE Audit_Log SHALL record: user_id, action type, resource type, resource ID, timestamp, metadata
3. THE API SHALL log actions including: user creation, role changes, company creation, event publication, account deletion
4. THE Audit_Log entries SHALL be immutable after creation
5. THE API SHALL retain Audit_Log entries for 7 years minimum
6. WHERE a SUPERADMIN views audit logs, THE API SHALL provide filtering and search capabilities
7. THE API SHALL exclude sensitive data (passwords, tokens) from audit log metadata


### Requirement 28: Performance Requirements

**User Story:** As a user, I want the platform to respond quickly, so that I have a smooth experience.

#### Acceptance Criteria

1. THE API SHALL respond to 99% of requests within 300 milliseconds
2. THE API SHALL handle 50,000 concurrent users during peak load
3. WHEN database queries are executed, THE API SHALL use connection pooling to optimize performance
4. THE API SHALL use Redis caching for frequently accessed data
5. THE API SHALL implement database query optimization with appropriate indexes
6. THE API SHALL use pagination for large result sets to limit response size
7. THE API SHALL monitor response times and alert when p99 exceeds 300ms

### Requirement 29: Internationalization

**User Story:** As a user, I want to use the platform in my preferred language, so that I can understand the interface.

#### Acceptance Criteria

1. THE API SHALL support Spanish (ES) and English (EN) languages
2. THE API SHALL store user language preference in the user profile
3. WHEN a user requests content, THE API SHALL return localized strings based on user preference
4. THE API SHALL use language codes following ISO 639-1 standard
5. THE API SHALL provide translation keys for all user-facing messages
6. THE Web_Platform and Mobile apps SHALL detect browser/device language as default
7. THE API SHALL allow users to change language preference at any time

### Requirement 30: Theme Support

**User Story:** As a user, I want to choose between dark and light themes, so that I can customize my viewing experience.

#### Acceptance Criteria

1. THE API SHALL store user theme preference (dark or light) in the user profile
2. THE Web_Platform SHALL apply the brand color palette: primary purple #7B2FBE, violet #C026D3, magenta #E040FB
3. WHILE dark theme is active, THE Web_Platform SHALL use background colors: #0A0A0F (dark), #12121A (card), #1A1A2E (surface)
4. WHILE dark theme is active, THE Web_Platform SHALL use text colors: #FFFFFF (primary), #A0A0B8 (secondary)
5. THE Web_Platform SHALL provide light theme color variants following accessibility guidelines
6. THE Mobile apps SHALL respect system theme preference by default
7. THE API SHALL allow users to override system theme with explicit preference


### Requirement 31: Monorepo Structure

**User Story:** As a developer, I want a well-organized monorepo, so that code is maintainable and reusable.

#### Acceptance Criteria

1. THE project SHALL use Turborepo or Nx for monorepo management
2. THE project SHALL include shared packages: ui, types, api-client, config
3. THE shared ui package SHALL contain reusable React components built with shadcn/ui
4. THE shared types package SHALL contain TypeScript type definitions shared across frontend applications
5. THE shared api-client package SHALL contain GraphQL client configuration and generated types
6. THE shared config package SHALL contain ESLint, Prettier, and TypeScript configurations
7. THE project SHALL use workspace dependencies to link shared packages
8. THE project SHALL support independent versioning of packages where needed

### Requirement 32: Development Environment

**User Story:** As a developer, I want a consistent development environment, so that I can start working quickly.

#### Acceptance Criteria

1. THE project SHALL provide a Docker Compose configuration for local development
2. THE Docker Compose setup SHALL include services: api, web, postgres, redis, mailhog
3. WHEN a developer runs docker-compose up, THE environment SHALL start all required services
4. THE project SHALL provide environment variable templates (.env.example files)
5. THE project SHALL include database seeding scripts for development data
6. THE API SHALL support hot reloading during development
7. THE Web_Platform SHALL support hot module replacement during development

### Requirement 33: Database Seeding

**User Story:** As a developer, I want to seed the database with test data, so that I can develop and test features.

#### Acceptance Criteria

1. THE project SHALL provide Ecto seed scripts for development data
2. THE seed scripts SHALL create sample users with known credentials
3. THE seed scripts SHALL create sample companies with associated managers
4. THE seed scripts SHALL create sample venues
5. THE seed scripts SHALL create sample events in various visibility states
6. THE seed scripts SHALL be idempotent and safe to run multiple times
7. THE seed scripts SHALL not run in production environment


### Requirement 34: Project Documentation

**User Story:** As a developer or AI agent, I want comprehensive project documentation, so that I can understand and contribute to the codebase.

#### Acceptance Criteria

1. THE project SHALL include a README.md with project overview, quick start instructions, and architecture summary
2. THE project SHALL include a STACK.md documenting technology choices and justifications
3. THE project SHALL include a CONTEXT.md as a living document tracking system state and recent changes
4. THE project SHALL include an AGENTS.md providing guidance for AI agents working on the project
5. THE project SHALL include a ROADMAP.md documenting project phases and changelog
6. THE documentation SHALL be maintained in the repository root
7. THE documentation SHALL be updated when significant architectural changes occur

### Requirement 35: GraphQL Schema Definition

**User Story:** As a frontend developer, I want a well-defined GraphQL schema, so that I can build client applications.

#### Acceptance Criteria

1. THE API SHALL define GraphQL types for: User, Company, Event, Venue, Session
2. THE API SHALL provide queries for: currentUser, events, event, companies, company, venues
3. THE API SHALL provide mutations for: register, login, refreshToken, updateProfile, createCompany, createEvent, updateEvent, publishEvent
4. THE API SHALL use GraphQL input types for complex mutation arguments
5. THE API SHALL define GraphQL enums for: Role, EventVisibility, VenueLayoutType, Language, Theme
6. THE API SHALL provide GraphQL interfaces where appropriate for polymorphic types
7. THE API SHALL generate schema documentation accessible in development

### Requirement 36: API Error Codes

**User Story:** As a frontend developer, I want consistent error codes, so that I can handle errors appropriately.

#### Acceptance Criteria

1. THE API SHALL define standard error codes: AUTHENTICATION_FAILED, AUTHORIZATION_FAILED, VALIDATION_ERROR, NOT_FOUND, RATE_LIMITED, INTERNAL_ERROR
2. WHEN an error occurs, THE API SHALL return the appropriate error code
3. THE API SHALL include human-readable error messages with error codes
4. THE API SHALL include field-level error details for validation errors
5. THE API SHALL use consistent error response structure across GraphQL and REST endpoints
6. THE API SHALL document all error codes and their meanings
7. THE API SHALL localize error messages based on user language preference


### Requirement 37: Session Management

**User Story:** As a user, I want to manage my active sessions, so that I can control where I'm logged in.

#### Acceptance Criteria

1. WHEN a user authenticates, THE API SHALL create a Session record with device information
2. THE Session record SHALL store: user_id, device_type, device_name, ip_address, user_agent, last_active_at
3. WHEN a user requests their sessions, THE API SHALL return all active sessions
4. WHEN a user revokes a session, THE API SHALL invalidate the associated Refresh_Token
5. WHEN a user logs out, THE API SHALL invalidate the current session's Refresh_Token
6. THE API SHALL automatically clean up expired sessions daily
7. WHERE a user has more than 10 active sessions, THE API SHALL revoke the oldest sessions

### Requirement 38: Payment Provider Interface

**User Story:** As a developer, I want an abstracted payment provider interface, so that we can support multiple payment processors.

#### Acceptance Criteria

1. THE API SHALL define a PaymentProvider interface with methods: createPaymentIntent, capturePayment, refundPayment, getPaymentStatus
2. THE API SHALL implement the PaymentProvider interface for Stripe
3. THE API SHALL implement the PaymentProvider interface for Redsys
4. THE API SHALL implement the PaymentProvider interface for PayPal
5. THE API SHALL implement the PaymentProvider interface for Revolut Pay
6. THE API SHALL implement the PaymentProvider interface for Google Pay
7. THE API SHALL implement the PaymentProvider interface for Apple Pay
8. THE API SHALL store payment provider configuration in environment variables
9. THE API SHALL allow selecting payment provider per transaction
10. THE API SHALL handle provider-specific webhook formats through the REST webhook endpoint

### Requirement 39: Real-Time Communication Setup

**User Story:** As a developer, I want real-time communication infrastructure, so that we can build live features.

#### Acceptance Criteria

1. THE API SHALL configure Phoenix Channels for WebSocket connections
2. THE API SHALL configure Phoenix PubSub for message broadcasting
3. THE API SHALL authenticate WebSocket connections using Access_Tokens
4. THE API SHALL provide a presence tracking system for online users
5. THE API SHALL support broadcasting messages to specific users or channels
6. THE API SHALL handle WebSocket disconnections gracefully with reconnection support
7. THE API SHALL rate-limit WebSocket messages to prevent abuse


### Requirement 40: Background Job Processing

**User Story:** As a developer, I want background job processing, so that long-running tasks don't block API responses.

#### Acceptance Criteria

1. THE API SHALL use Oban for background job processing
2. THE API SHALL define job queues: default, emails, webhooks, notifications
3. THE API SHALL process email sending jobs asynchronously
4. THE API SHALL process webhook delivery jobs asynchronously with retry logic
5. WHEN a job fails, THE API SHALL retry with exponential backoff up to 5 attempts
6. THE API SHALL provide job monitoring and status tracking
7. THE API SHALL allow manual job retry for failed jobs through Backoffice

### Requirement 41: Email Infrastructure

**User Story:** As a user, I want to receive email notifications, so that I stay informed about my account.

#### Acceptance Criteria

1. THE API SHALL integrate with an email service provider for production
2. THE API SHALL use Mailhog for email testing in development
3. THE API SHALL send emails for: registration confirmation, password reset, invitation, account deletion confirmation
4. THE API SHALL use email templates with consistent branding
5. THE API SHALL include unsubscribe links in notification emails
6. THE API SHALL respect user email preferences and unsubscribe requests
7. THE API SHALL track email delivery status and handle bounces

### Requirement 42: File Upload and Storage

**User Story:** As a user, I want to upload images, so that I can customize my profile and company.

#### Acceptance Criteria

1. THE API SHALL accept file uploads for avatars and company logos
2. THE API SHALL validate file types: JPEG, PNG, WebP, SVG (logos only)
3. THE API SHALL validate file sizes: max 5MB for avatars, max 10MB for logos
4. THE API SHALL store uploaded files in cloud storage (S3-compatible)
5. THE API SHALL generate unique filenames to prevent collisions
6. THE API SHALL serve uploaded files through a CDN
7. WHEN a user updates their avatar, THE API SHALL delete the previous avatar file


### Requirement 43: Health Check and Monitoring

**User Story:** As a DevOps engineer, I want health check endpoints, so that I can monitor system status.

#### Acceptance Criteria

1. THE API SHALL provide a /health endpoint returning system status
2. THE /health endpoint SHALL check database connectivity
3. THE /health endpoint SHALL check Redis connectivity
4. THE /health endpoint SHALL return HTTP 200 when all systems are healthy
5. THE /health endpoint SHALL return HTTP 503 when any critical system is unhealthy
6. THE API SHALL provide a /metrics endpoint for Prometheus scraping
7. THE API SHALL expose metrics for: request count, response time, error rate, active connections

### Requirement 44: Configuration Management

**User Story:** As a developer, I want centralized configuration, so that environment-specific settings are manageable.

#### Acceptance Criteria

1. THE API SHALL load configuration from environment variables
2. THE API SHALL provide sensible defaults for development environment
3. THE API SHALL require explicit configuration for production environment
4. THE API SHALL validate required configuration on startup
5. WHEN required configuration is missing, THE API SHALL fail to start with a clear error message
6. THE API SHALL support configuration for: database, Redis, email, file storage, payment providers, OAuth providers
7. THE project SHALL provide .env.example files documenting all configuration options

### Requirement 45: Mobile App Authentication Flow

**User Story:** As a mobile app user, I want seamless authentication, so that I can access the platform on my device.

#### Acceptance Criteria

1. THE Consumer_App and Manager_App SHALL support email/password authentication
2. THE Consumer_App and Manager_App SHALL support OAuth2 authentication (Google, Apple Sign-In)
3. THE Mobile apps SHALL store Access_Tokens securely using platform secure storage
4. THE Mobile apps SHALL store Refresh_Tokens securely using platform secure storage
5. WHEN an Access_Token expires, THE Mobile apps SHALL automatically refresh using the Refresh_Token
6. WHEN a Refresh_Token expires, THE Mobile apps SHALL prompt the user to log in again
7. THE Mobile apps SHALL send device information during authentication for session tracking


### Requirement 46: Web Platform Authentication Flow

**User Story:** As a web user, I want secure authentication, so that I can access the platform in my browser.

#### Acceptance Criteria

1. THE Web_Platform SHALL support email/password authentication
2. THE Web_Platform SHALL support OAuth2 authentication (Google, Apple Sign-In)
3. THE Web_Platform SHALL store Access_Tokens in memory only
4. THE Web_Platform SHALL store Refresh_Tokens in HttpOnly, Secure, SameSite cookies
5. WHEN an Access_Token expires, THE Web_Platform SHALL automatically refresh using the Refresh_Token
6. WHEN a Refresh_Token expires, THE Web_Platform SHALL redirect the user to login
7. THE Web_Platform SHALL clear all tokens on logout

### Requirement 47: Backoffice Access Control

**User Story:** As a ZENY team member, I want to access the backoffice, so that I can manage the platform.

#### Acceptance Criteria

1. THE Backoffice SHALL require SUPERADMIN or SUPPORT role for access
2. WHEN a user without required role attempts to access Backoffice, THE system SHALL deny access
3. THE Backoffice SHALL provide user management interface for SUPERADMIN
4. THE Backoffice SHALL provide company management interface for SUPERADMIN
5. THE Backoffice SHALL provide audit log viewing interface
6. THE Backoffice SHALL provide system health monitoring dashboard
7. THE Backoffice SHALL log all administrative actions in the Audit_Log

### Requirement 48: GraphQL Client Code Generation

**User Story:** As a frontend developer, I want type-safe GraphQL clients, so that I can avoid runtime errors.

#### Acceptance Criteria

1. THE project SHALL use GraphQL Code Generator for client code generation
2. THE project SHALL generate TypeScript types from the GraphQL schema
3. THE project SHALL generate React hooks for GraphQL queries and mutations
4. THE project SHALL generate type-safe query builders
5. THE generated code SHALL be committed to version control
6. THE project SHALL provide npm scripts to regenerate types when schema changes
7. THE project SHALL validate that generated types are up-to-date in CI pipeline


### Requirement 49: Accessibility Compliance

**User Story:** As a user with disabilities, I want the platform to be accessible, so that I can use all features.

#### Acceptance Criteria

1. THE Web_Platform SHALL use semantic HTML elements
2. THE Web_Platform SHALL provide alt text for all images
3. THE Web_Platform SHALL support keyboard navigation for all interactive elements
4. THE Web_Platform SHALL maintain color contrast ratios meeting WCAG AA standards
5. THE Web_Platform SHALL provide focus indicators for interactive elements
6. THE Web_Platform SHALL use ARIA labels where semantic HTML is insufficient
7. THE Mobile apps SHALL support screen readers (VoiceOver, TalkBack)

### Requirement 50: Testing Infrastructure

**User Story:** As a developer, I want testing infrastructure, so that I can verify code correctness.

#### Acceptance Criteria

1. THE API SHALL use ExUnit for unit and integration testing
2. THE project SHALL maintain test coverage above 80% for critical paths
3. THE API SHALL provide test fixtures and factories for test data generation
4. THE project SHALL run tests in CI pipeline on every commit
5. THE project SHALL use property-based testing for critical algorithms
6. THE Web_Platform SHALL use Jest and React Testing Library for component testing
7. THE project SHALL provide end-to-end testing setup using Playwright or Cypress

### Requirement 51: CI/CD Pipeline

**User Story:** As a developer, I want automated CI/CD, so that deployments are reliable and consistent.

#### Acceptance Criteria

1. THE project SHALL run linting on every commit
2. THE project SHALL run tests on every commit
3. THE project SHALL run type checking on every commit
4. THE project SHALL build all applications on every commit
5. WHEN all checks pass on main branch, THE pipeline SHALL deploy to staging environment
6. THE pipeline SHALL require manual approval for production deployment
7. THE pipeline SHALL run database migrations before deploying new API versions


### Requirement 52: Environment Separation

**User Story:** As a DevOps engineer, I want separate environments, so that we can test changes safely.

#### Acceptance Criteria

1. THE project SHALL maintain separate environments: development, staging, production
2. THE development environment SHALL use local Docker containers
3. THE staging environment SHALL mirror production configuration
4. THE production environment SHALL use managed cloud services
5. THE environments SHALL use separate databases
6. THE environments SHALL use separate API keys and secrets
7. THE project SHALL document environment-specific configuration differences

### Requirement 53: Logging and Observability

**User Story:** As a DevOps engineer, I want comprehensive logging, so that I can troubleshoot production issues.

#### Acceptance Criteria

1. THE API SHALL use structured logging with JSON format
2. THE API SHALL include request ID in all log entries for request tracing
3. THE API SHALL log at appropriate levels: debug, info, warn, error
4. THE API SHALL integrate with centralized logging service (e.g., Datadog, New Relic)
5. THE API SHALL provide distributed tracing for request flows
6. THE API SHALL alert on error rate thresholds
7. THE API SHALL retain logs for 90 days minimum

### Requirement 54: Database Backup and Recovery

**User Story:** As a DevOps engineer, I want automated database backups, so that data can be recovered if needed.

#### Acceptance Criteria

1. THE system SHALL perform automated daily database backups
2. THE system SHALL retain daily backups for 30 days
3. THE system SHALL retain weekly backups for 90 days
4. THE system SHALL store backups in geographically separate location
5. THE system SHALL encrypt backups at rest
6. THE system SHALL test backup restoration monthly
7. THE system SHALL document recovery procedures


### Requirement 55: Scalability Architecture

**User Story:** As a platform architect, I want the system to scale horizontally, so that we can handle growth.

#### Acceptance Criteria

1. THE API SHALL be stateless to support horizontal scaling
2. THE API SHALL store session state in Redis, not in-memory
3. THE API SHALL use database connection pooling with configurable pool size
4. THE API SHALL support running multiple API instances behind a load balancer
5. THE API SHALL use Redis for distributed caching across instances
6. THE API SHALL use Redis for distributed rate limiting across instances
7. THE system SHALL support auto-scaling based on CPU and memory metrics

### Requirement 56: Search Infrastructure Foundation

**User Story:** As a user, I want fast event search, so that I can find events quickly.

#### Acceptance Criteria

1. THE API SHALL integrate with Meilisearch or Typesense for search functionality
2. THE API SHALL index events in the search engine when published
3. THE API SHALL remove events from search index when archived
4. THE API SHALL support full-text search on event title and description
5. THE API SHALL support filtering search results by category and date
6. THE API SHALL return search results within 100 milliseconds
7. THE API SHALL sync search index with database on startup

### Requirement 57: Cache Strategy

**User Story:** As a platform architect, I want effective caching, so that database load is minimized.

#### Acceptance Criteria

1. THE API SHALL cache frequently accessed data in Redis
2. THE API SHALL cache user profile data with 5-minute TTL
3. THE API SHALL cache event listings with 1-minute TTL
4. THE API SHALL cache venue data with 10-minute TTL
5. WHEN data is updated, THE API SHALL invalidate relevant cache entries
6. THE API SHALL use cache-aside pattern for read operations
7. THE API SHALL monitor cache hit rates and alert on degradation


### Requirement 58: API Versioning Strategy

**User Story:** As a platform architect, I want API versioning, so that we can evolve the API without breaking clients.

#### Acceptance Criteria

1. THE API SHALL use GraphQL schema evolution for backward-compatible changes
2. THE API SHALL deprecate fields before removing them
3. THE API SHALL document deprecated fields with deprecation reason and alternative
4. THE API SHALL maintain deprecated fields for at least 6 months
5. THE API SHALL version REST endpoints using URL path versioning (e.g., /v1/webhooks)
6. THE API SHALL support multiple API versions simultaneously during transition periods
7. THE API SHALL monitor usage of deprecated fields and notify clients

### Requirement 59: Mobile App Configuration

**User Story:** As a mobile developer, I want centralized app configuration, so that settings can be updated without app releases.

#### Acceptance Criteria

1. THE API SHALL provide a configuration endpoint for mobile apps
2. THE configuration endpoint SHALL return: API base URL, feature flags, minimum supported app version
3. THE Mobile apps SHALL fetch configuration on startup
4. THE Mobile apps SHALL cache configuration locally
5. WHEN the app version is below minimum supported version, THE Mobile apps SHALL prompt user to update
6. THE API SHALL allow updating mobile configuration without API deployment
7. THE configuration SHALL support A/B testing flags for gradual feature rollout

### Requirement 60: Feature Flags

**User Story:** As a product manager, I want feature flags, so that we can control feature rollout.

#### Acceptance Criteria

1. THE API SHALL support feature flags stored in database or configuration service
2. THE API SHALL evaluate feature flags per user or globally
3. THE API SHALL allow enabling features for specific user segments
4. THE API SHALL provide an interface for toggling feature flags
5. THE API SHALL log feature flag evaluations for analytics
6. THE API SHALL cache feature flag state with short TTL
7. THE Backoffice SHALL provide UI for managing feature flags


### Requirement 61: Data Validation and Sanitization

**User Story:** As a security engineer, I want comprehensive input validation, so that invalid data is rejected.

#### Acceptance Criteria

1. THE API SHALL validate all input data using Ecto changesets
2. THE API SHALL define validation rules for each field: type, format, length, range
3. WHEN validation fails, THE API SHALL return detailed field-level error messages
4. THE API SHALL sanitize string inputs to remove potentially harmful content
5. THE API SHALL validate email addresses using RFC 5322 format
6. THE API SHALL validate phone numbers using E.164 format
7. THE API SHALL validate URLs using standard URL format

### Requirement 62: Notification Preferences

**User Story:** As a user, I want to control my notification preferences, so that I only receive relevant notifications.

#### Acceptance Criteria

1. THE API SHALL store notification preferences per user
2. THE API SHALL support notification channels: email, push, SMS
3. THE API SHALL support notification types: account, events, marketing
4. WHEN a user updates preferences, THE API SHALL validate and save the changes
5. THE API SHALL respect user preferences when sending notifications
6. THE API SHALL provide a global unsubscribe option for marketing communications
7. THE API SHALL honor unsubscribe requests immediately

### Requirement 63: Timezone Handling

**User Story:** As a user, I want events displayed in my timezone, so that I know the correct local time.

#### Acceptance Criteria

1. THE API SHALL store all timestamps in UTC
2. THE API SHALL store event times with timezone information
3. THE API SHALL accept timezone-aware datetime inputs
4. THE API SHALL return timestamps in ISO 8601 format with timezone
5. THE Web_Platform and Mobile apps SHALL display times in user's local timezone
6. THE API SHALL validate that event start and end times are in the same timezone
7. THE API SHALL support timezone conversion for event queries


### Requirement 64: Image Processing

**User Story:** As a user, I want uploaded images optimized, so that the platform loads quickly.

#### Acceptance Criteria

1. WHEN an image is uploaded, THE API SHALL generate multiple sizes: thumbnail, medium, large
2. THE API SHALL optimize images for web delivery
3. THE API SHALL convert images to WebP format for modern browsers
4. THE API SHALL maintain original aspect ratio during resizing
5. THE API SHALL strip EXIF metadata from uploaded images for privacy
6. THE API SHALL validate image dimensions and reject images larger than 10000x10000 pixels
7. THE API SHALL process images asynchronously using background jobs

### Requirement 65: API Documentation

**User Story:** As a developer, I want comprehensive API documentation, so that I can integrate with the platform.

#### Acceptance Criteria

1. THE project SHALL generate GraphQL schema documentation automatically
2. THE project SHALL provide REST API documentation using OpenAPI/Swagger
3. THE documentation SHALL include request/response examples
4. THE documentation SHALL document authentication requirements
5. THE documentation SHALL document rate limits
6. THE documentation SHALL document error codes and responses
7. THE documentation SHALL be accessible at /docs endpoint in development

### Requirement 66: Compliance and Privacy

**User Story:** As a compliance officer, I want GDPR compliance features, so that we meet regulatory requirements.

#### Acceptance Criteria

1. THE API SHALL provide data portability through export functionality
2. THE API SHALL provide right to erasure through account deletion
3. THE API SHALL obtain explicit consent for data processing during registration
4. THE API SHALL maintain records of consent
5. THE API SHALL allow users to withdraw consent
6. THE API SHALL process data deletion requests within 30 days
7. THE API SHALL notify users of privacy policy changes


### Requirement 67: Idempotency for Critical Operations

**User Story:** As a developer, I want idempotent operations, so that retries don't cause duplicate actions.

#### Acceptance Criteria

1. THE API SHALL support idempotency keys for critical mutations
2. WHEN a request includes an idempotency key, THE API SHALL check for previous requests with the same key
3. WHEN a duplicate idempotency key is detected, THE API SHALL return the cached response
4. THE API SHALL store idempotency keys with 24-hour expiration
5. THE API SHALL apply idempotency to: payment operations, ticket purchases, account creation
6. THE API SHALL use Redis for idempotency key storage
7. THE API SHALL document idempotency requirements in API documentation

### Requirement 68: Graceful Degradation

**User Story:** As a platform architect, I want graceful degradation, so that the system remains partially functional during outages.

#### Acceptance Criteria

1. WHEN Redis is unavailable, THE API SHALL continue operating without caching
2. WHEN the search service is unavailable, THE API SHALL fall back to database queries
3. WHEN email service is unavailable, THE API SHALL queue emails for later delivery
4. WHEN file storage is unavailable, THE API SHALL return appropriate errors without crashing
5. THE API SHALL log degraded service warnings
6. THE API SHALL monitor external service health
7. THE API SHALL alert operations team when services are degraded

### Requirement 69: Request Validation and Sanitization

**User Story:** As a security engineer, I want request validation, so that malicious requests are blocked.

#### Acceptance Criteria

1. THE API SHALL validate Content-Type headers for all requests
2. THE API SHALL reject requests with invalid JSON payloads
3. THE API SHALL limit request body size to 10MB maximum
4. THE API SHALL validate GraphQL query structure before execution
5. THE API SHALL reject requests with null bytes in strings
6. THE API SHALL validate that uploaded files match their declared MIME types
7. THE API SHALL scan uploaded files for malware signatures


### Requirement 70: Dependency Management

**User Story:** As a developer, I want secure dependency management, so that vulnerabilities are minimized.

#### Acceptance Criteria

1. THE project SHALL use lock files for all package managers (mix.lock, package-lock.json)
2. THE project SHALL run automated dependency vulnerability scanning in CI
3. THE project SHALL update dependencies regularly
4. WHEN a critical vulnerability is detected, THE project SHALL update the dependency within 48 hours
5. THE project SHALL document known vulnerabilities and mitigation strategies
6. THE project SHALL use Dependabot or similar for automated dependency updates
7. THE project SHALL review and test dependency updates before merging

### Requirement 71: Code Quality Standards

**User Story:** As a developer, I want consistent code quality, so that the codebase is maintainable.

#### Acceptance Criteria

1. THE project SHALL use Credo for Elixir code linting
2. THE project SHALL use ESLint for TypeScript/JavaScript code linting
3. THE project SHALL use Prettier for code formatting
4. THE project SHALL enforce linting rules in CI pipeline
5. THE project SHALL use consistent naming conventions across the codebase
6. THE project SHALL require code review approval before merging
7. THE project SHALL maintain code documentation for complex logic

### Requirement 72: Secrets Management

**User Story:** As a security engineer, I want secure secrets management, so that credentials are protected.

#### Acceptance Criteria

1. THE project SHALL store secrets in environment variables, not in code
2. THE project SHALL use a secrets management service in production (e.g., AWS Secrets Manager, Vault)
3. THE project SHALL rotate secrets regularly
4. THE project SHALL encrypt secrets at rest
5. THE project SHALL limit access to secrets based on role
6. THE project SHALL audit secret access
7. THE project SHALL never log secrets or include them in error messages


### Requirement 73: Disaster Recovery Plan

**User Story:** As a DevOps engineer, I want a disaster recovery plan, so that we can recover from catastrophic failures.

#### Acceptance Criteria

1. THE project SHALL document disaster recovery procedures
2. THE project SHALL define Recovery Time Objective (RTO) of 4 hours
3. THE project SHALL define Recovery Point Objective (RPO) of 1 hour
4. THE project SHALL maintain infrastructure-as-code for rapid environment recreation
5. THE project SHALL test disaster recovery procedures quarterly
6. THE project SHALL maintain runbooks for common failure scenarios
7. THE project SHALL designate on-call personnel for incident response

### Requirement 74: Performance Monitoring

**User Story:** As a DevOps engineer, I want performance monitoring, so that I can identify bottlenecks.

#### Acceptance Criteria

1. THE API SHALL track response time percentiles (p50, p95, p99)
2. THE API SHALL track database query performance
3. THE API SHALL track external service call latency
4. THE API SHALL track memory and CPU usage
5. THE API SHALL alert when performance degrades beyond thresholds
6. THE API SHALL provide performance dashboards
7. THE API SHALL support distributed tracing for complex request flows

### Requirement 75: User Feedback and Support

**User Story:** As a user, I want to provide feedback, so that I can report issues or suggest improvements.

#### Acceptance Criteria

1. THE Web_Platform and Mobile apps SHALL provide a feedback submission form
2. WHEN a user submits feedback, THE API SHALL create a support ticket
3. THE API SHALL send confirmation email when feedback is received
4. THE Backoffice SHALL provide interface for viewing and responding to feedback
5. THE API SHALL categorize feedback: bug report, feature request, general feedback
6. THE API SHALL allow attaching screenshots to feedback submissions
7. THE API SHALL notify support team of new feedback submissions


---

## Extended Requirements (TFG Demo Completion)

The following requirements cover the work defined in Phases 12–17 of `tasks.md`. They extend the Core Platform Foundation toward a demo-ready TFG deliverable (ticket purchase, scanner mode, translations, polished apps, local/NAS deployment). Unless stated otherwise, the security, audit, rate-limiting, and observability rules from Requirements 1–75 still apply.

### Requirement 76: Technical Debt Remediation

**User Story:** As a developer, I want the known technical debt closed before the demo, so that the platform behaves consistently under the supported quality gates.

#### Acceptance Criteria

1. THE API SHALL reach a measured line coverage of 80% overall as reported by `mix coveralls.json`
2. THE API SHALL reach 90% line coverage on critical paths (Accounts, Auth, Authorization, Tickets, Scanner)
3. THE API SHALL enforce a maximum GraphQL query depth of 10 and reject deeper queries with a structured error
4. THE API SHALL enforce a maximum GraphQL query complexity of 200 points and reject heavier queries with a structured error
5. WHEN the full test suite runs, THE `ForceSSL` plug SHALL not cause redirects in the `test` environment
6. THE API SHALL expose `myCompanyEvents` and `myCompany` GraphQL resolvers scoped to the authenticated user's company roles
7. WHEN `@zeny/api-client` codegen runs, THE generated types SHALL include the new resolvers and be consumable by mobile apps

### Requirement 77: Backend Internationalization

**User Story:** As a user, I want API-generated content in my preferred language, so that errors, emails, and notifications are understandable.

#### Acceptance Criteria

1. THE API SHALL use Gettext with at minimum the `es` and `en` locales
2. THE API SHALL resolve the request locale from (in order): authenticated user preference, `Accept-Language` header, fallback `es`
3. WHEN a GraphQL error is returned, THE API SHALL translate the user-facing message to the resolved locale
4. WHEN an email is queued for a user, THE email template SHALL be rendered in the user's stored language preference
5. THE API SHALL ship translated templates for welcome, password reset, invitation, account deletion, unsubscribe, and ticket confirmation emails
6. THE API SHALL expose a `setLanguage` mutation that updates the authenticated user's language preference
7. THE translation catalog SHALL support adding new locales without code changes beyond adding a `.po` file

### Requirement 78: Frontend Internationalization

**User Story:** As a user, I want the web, backoffice, and mobile apps to display in my language, so that the whole product feels localized.

#### Acceptance Criteria

1. THE Web_Platform SHALL support `es` and `en` via `next-intl` (or equivalent) with route-level or layout-level locale resolution
2. THE Backoffice SHALL support `es` and `en` using the same strategy as Web_Platform
3. THE Consumer_App and Manager_App SHALL support `es` and `en` via `expo-localization` + `i18next`
4. WHEN the app starts, THE app SHALL initialize the locale from (in order): user preference from API, device locale, fallback `es`
5. THE Web_Platform and Backoffice SHALL include a visible language switcher that persists the choice to the authenticated user's profile when logged in
6. THE frontend apps SHALL externalize all user-facing strings into translation catalogs (JSON or PO); no hardcoded user-facing strings
7. THE frontend apps SHALL fall back to the `es` string when a key is missing in the active locale and log a missing-translation warning in development

### Requirement 79: Local Deployment

**User Story:** As a student running the TFG demo, I want a one-command local deployment, so that the full platform boots on a laptop.

#### Acceptance Criteria

1. THE project SHALL provide `scripts/start-local.sh` and `scripts/start-local.ps1` that boot PostgreSQL, Redis, Meilisearch, Mailhog, API, web, backoffice, and mobile dev servers
2. THE local start script SHALL verify required tools (Docker, Node, pnpm, Elixir via WSL) and fail fast with a clear message if any are missing
3. THE project SHALL provide a `docker-compose.local-prod.yml` that builds production-style images for API, web, and backoffice and runs them behind a reverse proxy
4. THE API SHALL provide a demo seed script that populates companies, venues, events, ticket types, and users with realistic data, runnable via `mix run priv/repo/seeds/demo.exs`
5. THE demo seed SHALL be idempotent and safe to re-run
6. THE demo seed SHALL NOT run when `MIX_ENV=prod` unless an explicit `ALLOW_DEMO_SEED=true` env var is set
7. THE project SHALL document all local ports (4000 API, 3000 web, 3001 backoffice, 19000/19006 Expo, 8025 Mailhog, 7700 Meilisearch, 16686 Jaeger) in the local setup guide

### Requirement 80: NAS Deployment

**User Story:** As the TFG author, I want to host the demo on my home NAS, so that the project is publicly reachable without AWS costs.

#### Acceptance Criteria

1. THE project SHALL provide `docker-compose.nas.yml` that runs the full stack on a single host with resource limits suitable for consumer NAS hardware
2. THE NAS compose SHALL include a reverse proxy (Traefik or Caddy) with automatic TLS via Let's Encrypt
3. THE NAS deployment SHALL use persistent named volumes for PostgreSQL, Redis, Meilisearch, and uploaded files
4. THE project SHALL provide `scripts/deploy-nas.sh` that builds images, pushes them to the NAS, and restarts services with zero manual SSH steps beyond the first bootstrap
5. THE NAS deployment SHALL document the network configuration required (router port forwarding, DNS record, TLS email)
6. THE NAS deployment SHALL include a nightly backup job that writes encrypted PostgreSQL dumps to a separate volume
7. THE NAS deployment documentation SHALL list a restore procedure from the nightly backup verified at least once

### Requirement 81: AWS Deployment (Optional)

**User Story:** As the TFG author, I want AWS deployment to remain a documented option, so that I can demonstrate cloud readiness without paying full EKS costs.

#### Acceptance Criteria

1. THE project SHALL keep the existing Terraform modules valid and document the estimated monthly cost of the full EKS stack
2. THE project SHALL provide a lightweight AWS alternative: a single EC2 (t3.medium or equivalent) running the NAS-style Docker Compose, optionally backed by RDS and ElastiCache
3. THE AWS documentation SHALL include a cost comparison table for: EKS full stack, single EC2 + RDS, single EC2 self-hosted data stores
4. THE Terraform module cross-references that are currently unverified (EKS OIDC outputs, RDS primary ARN used by secrets module) SHALL be reviewed and fixed before `terraform apply`
5. THE AWS documentation SHALL explicitly mark AWS deployment as optional for the TFG and NOT required to pass the demo
6. THE secrets-rotation Lambda placeholder SHALL either be replaced with a working implementation or marked as disabled in the Terraform variables
7. THE AWS documentation SHALL explain how to tear down resources to avoid ongoing charges

### Requirement 82: Demo-Grade Web Experience

**User Story:** As a visitor, I want a polished web experience, so that the demo feels like a real product.

#### Acceptance Criteria

1. THE Web_Platform SHALL include a marketing landing page with hero, featured events, categories, and a primary call to action
2. THE Web_Platform event detail page SHALL render hero media, date and venue info, a ticket purchase entry point, and related events
3. THE Web_Platform SHALL provide a user dashboard with "my tickets", "my events" (when applicable), and quick actions
4. THE Web_Platform SHALL support dark and light themes, apply the ZENY brand palette, and persist the user's choice both locally and on the server
5. THE Web_Platform SHALL show skeleton loaders for data-dependent screens and render graceful error boundaries with retry
6. THE Web_Platform SHALL display toast notifications for user-initiated actions (save, publish, invite, purchase)
7. THE Web_Platform SHALL remain accessible to WCAG 2.1 AA on all new screens

### Requirement 83: Consumer Mobile App Completion

**User Story:** As a consumer, I want the mobile app to feel finished, so that I can browse, buy, and manage tickets.

#### Acceptance Criteria

1. THE Consumer_App SHALL support Google and Apple OAuth login via `expo-auth-session`
2. THE Consumer_App SHALL provide a marketplace screen with category-based discovery and horizontally scrollable sections
3. THE Consumer_App SHALL provide an artist/organizer profile screen listing their published events
4. THE Consumer_App SHALL replace every `ActivityIndicator` placeholder with a skeleton loader for initial screen loads
5. THE Consumer_App SHALL paginate event, artist, and ticket lists using cursor-based pagination with infinite scroll (onEndReached)
6. THE Consumer_App SHALL provide a tab bar with ZENY branding and smooth transitions between tabs
7. THE Consumer_App SHALL support deep links to event detail, ticket detail, and artist screens

### Requirement 84: Manager Mobile App Completion

**User Story:** As an event manager, I want the manager app to support day-to-day operations, so that it is usable on event day.

#### Acceptance Criteria

1. THE Manager_App event creation form SHALL include a searchable venue picker instead of a raw UUID field
2. THE Manager_App SHALL provide an event statistics screen with ticket sales, scan count, and revenue views (placeholder data is acceptable until tickets land)
3. THE Manager_App SHALL provide a home dashboard with cards for upcoming events, recent activity, and quick actions
4. THE Manager_App SHALL expose publish and archive actions with confirmation dialogs
5. THE Manager_App SHALL show a manager list with role badges on the company detail screen
6. THE Manager_App SHALL support logout via the profile screen, clearing SecureStore tokens and navigating to the login screen
7. THE Manager_App SHALL respect the device locale set in Requirement 78

### Requirement 85: Backoffice Enhancements

**User Story:** As an operator, I want richer views in the backoffice, so that I can monitor and act on the platform.

#### Acceptance Criteria

1. THE Backoffice SHALL display charts for user growth, event creation trend, and platform health over time
2. THE Backoffice SHALL support bulk role assignment on the users page
3. THE Backoffice SHALL support bulk visibility changes on the events page
4. THE Backoffice SHALL allow exporting users, companies, events, and audit logs to CSV
5. THE Backoffice SHALL keep the SUPERADMIN/SUPPORT access guard on every protected route
6. THE Backoffice SHALL honor the language switcher from Requirement 78
7. THE Backoffice SHALL record every bulk action in the Audit_Log with before/after counts

### Requirement 86: Ticket Domain

**User Story:** As a consumer, I want to purchase tickets to events, so that I can attend them.

#### Acceptance Criteria

1. THE API SHALL maintain a `ticket_types` table with id, event_id, name, description, price, currency, quantity, sold_count, sale_start, sale_end, and enforce price ≥ 0, quantity > 0, sale_start < sale_end
2. THE API SHALL maintain a `tickets` table with id, ticket_type_id, user_id, order_id, status, qr_code_hash, validated_at, validated_by, and status in {pending, active, used, cancelled, refunded}
3. THE API SHALL maintain an `orders` table with id, user_id, event_id, total_amount, currency, status in {pending, paid, failed, refunded}, payment_provider, payment_id, and foreign keys to users and events
4. THE API SHALL expose GraphQL types TicketType, Ticket, Order and mutations `createTicketType`, `updateTicketType`, `deleteTicketType`, `purchaseTickets`, as well as queries `myTickets`, `ticket`, `eventTicketTypes`
5. WHEN a purchase starts, THE API SHALL atomically decrement availability and reserve tickets for 15 minutes in state `pending`
6. WHEN a reservation expires without payment, THE API SHALL release the tickets and mark the order as `failed`
7. WHEN an order transitions to `paid`, THE API SHALL flip its tickets to `active`, generate their QR payloads, and emit an audit log entry

### Requirement 87: Ticket Purchase Flow

**User Story:** As a consumer, I want a smooth checkout, so that buying tickets does not fail mid-flow.

#### Acceptance Criteria

1. THE API SHALL integrate with Stripe using PaymentIntents and idempotency keys on each charge
2. THE API SHALL verify Stripe webhook signatures and process `payment_intent.succeeded`, `payment_intent.payment_failed`, and `charge.refunded` events
3. WHEN a payment succeeds, THE API SHALL send a ticket confirmation email with PDF-rendered tickets and QR codes
4. THE Web_Platform and Consumer_App SHALL render a ticket type picker, quantity selector, and Stripe Elements (web) or payment sheet (mobile) checkout
5. THE Web_Platform and Consumer_App SHALL display the order status and the user's active tickets after a successful purchase
6. WHEN a payment fails or expires, THE client SHALL show a clear error and offer a retry or return to event
7. THE API SHALL reject ticket purchases when the event visibility is not `published` or the sale window is closed

### Requirement 88: Scanner Mode (Core)

**User Story:** As an event operator, I want to validate tickets at the door, so that only valid tickets are admitted.

#### Acceptance Criteria

1. THE `packages/totp` package SHALL expose `generateTicketSecret`, `buildQrPayload`, `verifyQrPayload` functions using TOTP with a 30-second step and a device-specific drift tolerance of ±1 step
2. THE API SHALL expose a `scanTicket` mutation that accepts a QR payload, a scanner session id, and an optional offline timestamp
3. THE Manager_App scanner screen SHALL use `react-native-vision-camera` to read QR payloads and render a valid/invalid/already-used overlay within 50ms of decoding
4. WHEN a ticket is validated online, THE API SHALL mark the ticket `used`, store `validated_at` and `validated_by`, and emit a scan audit log entry
5. WHEN two scans arrive for the same ticket, THE API SHALL accept the first (earliest `validated_at`) and reject the second with `already_used`
6. THE scanner SHALL expose a scan history list for the current session showing status per scan
7. THE scanner SHALL remain functional while the app is in the foreground without draining more than 10% battery per hour on reference devices

### Requirement 89: Scanner Offline Validation and Sync

**User Story:** As an event operator, I want to validate tickets without internet, so that queues do not stall during network outages.

#### Acceptance Criteria

1. THE Manager_App SHALL allow downloading the ticket hash cache for a specific event before the event starts
2. THE hash cache SHALL be encrypted with AES-256-GCM and stored in Expo SecureStore (iOS Keychain / Android Keystore)
3. WHEN offline, THE scanner SHALL validate tickets against the local cache using the same TOTP window as the online path
4. Offline scan decisions SHALL be logged locally with ticket id, timestamp, and scanner session id
5. WHEN connectivity is restored, THE Manager_App SHALL sync queued scans to the API, using first-timestamp-wins server-side conflict resolution
6. WHEN a ticket is revoked, THE API SHALL publish the revocation through Phoenix Channels and scanners SHALL update their local cache in under one second when online
7. THE offline validation p99 decision time SHALL be under 50 milliseconds on reference devices

### Requirement 90: Demo Environment and TFG Artifacts

**User Story:** As an examiner, I want a convincing demo and a clear written record, so that I can evaluate the TFG.

#### Acceptance Criteria

1. THE project SHALL ship a demo seed that produces at least three companies, fifteen published events, multiple ticket types per event, and sample users with purchase history
2. THE project SHALL include a written walkthrough covering registration, browsing, purchase, scan, and backoffice admin
3. THE project SHALL include C4 diagrams (context, container, component) and a deployment diagram for local, NAS, and AWS
4. THE project SHALL include a technical report covering technology choices, architecture decisions (ADRs), the security model, and performance characteristics measured on the target environment
5. THE project SHALL include presentation materials (slides) and a backup video of the demo
6. THE full E2E test suite SHALL be green against the demo environment before the presentation
7. THE project SHALL document any feature marked as "placeholder" or "deferred" so examiners know the scope boundary

### Requirement 91: Quality-of-Life Features

**User Story:** As a user, I want small touches that make the product feel alive, so that the demo is memorable.

#### Acceptance Criteria

1. THE Consumer_App SHALL register for Expo push notifications and request permission after the first meaningful interaction, not on first launch
2. THE API SHALL send a push notification when a ticket purchase completes successfully
3. THE API SHALL schedule a reminder push 24 hours before an event for users holding active tickets to that event
4. THE Web_Platform event detail pages SHALL include Open Graph meta tags and shareable links
5. THE Consumer_App SHALL expose native share sheets for events and tickets
6. THE Consumer_App SHALL show a first-run onboarding flow of at most four screens that can be skipped at any time
7. Every feature added by Requirements 76–91 SHALL remain within the existing audit, rate-limit, observability, and security requirements
