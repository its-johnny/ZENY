# Implementation Plan: Core Platform Foundation

## Overview

This implementation plan breaks down the Core Platform Foundation feature into discrete, actionable coding tasks organized by implementation phase. The platform consists of an Elixir/Phoenix backend API, Next.js web application, Expo mobile apps (consumer and manager), and shared packages in an Nx monorepo.

The implementation follows an 11-phase approach over 16 weeks, building from core infrastructure through authentication, user management, event management, frontend applications, and production readiness.

## Performance Targets

- API response time: < 300ms p99
- Concurrent users: 50,000 during peak load
- Search response: < 100ms
- Test coverage: 80%+ overall, 90%+ for critical paths

## Tech Stack

- Monorepo: Nx
- Backend: Elixir + Phoenix, GraphQL (Absinthe), Oban
- Frontend Web: Next.js 14+, TypeScript, TailwindCSS + shadcn/ui
- Mobile: Expo SDK, React Native, TypeScript
- Database: PostgreSQL, Redis, Meilisearch
- Infrastructure: Docker, Kubernetes, GitHub Actions

## Tasks

### Phase 1: Core Infrastructure (Weeks 1-2)

- [x] 1. Initialize Nx monorepo and project structure
  - Create Nx workspace with npm/pnpm
  - Configure nx.json with caching and task orchestration
  - Set up workspace structure: apps/ and packages/ directories
  - Configure shared ESLint, Prettier, and TypeScript configs in packages/config
  - Create .gitignore and .env.example files
  - _Requirements: 31.1, 31.2, 31.7_

- [x] 2. Set up Docker Compose development environment
  - Create docker-compose.yml with PostgreSQL, Redis, Meilisearch, Mailhog services
  - Configure health checks for all services
  - Create .env.example files for each service
  - Document startup instructions in README.md
  - _Requirements: 32.1, 32.2, 32.3_

- [x] 3. Initialize Phoenix API application
  - Create Phoenix 1.7+ application in apps/api
  - Configure mix.exs with dependencies: Absinthe, Guardian, Oban, Ecto, Bcrypt
  - Set up application supervision tree
  - Configure endpoint with CORS and security headers
  - _Requirements: 35.1, 35.2_

- [x] 4. Create database schema and initial migrations
  - [x] 4.1 Create users table migration
    - Define schema with all fields: id, email, username, password_hash, phone, avatar_url, etc.
    - Add constraints: email format, username length, unique indexes
    - Add indexes on email, username, phone, global_role
    - _Requirements: 21.2, 21.9, 21.10_
  
  - [x] 4.2 Create companies table migration
    - Define schema with fields: id, name, description, logo_url, contact_email, website, settings
    - Add constraints and indexes
    - _Requirements: 21.3_
  
  - [x] 4.3 Create user_company_roles table migration
    - Define schema with user_id, company_id, role foreign keys
    - Add unique constraint on (user_id, company_id)
    - Add indexes for efficient lookups
    - _Requirements: 21.4_
  
  - [x] 4.4 Create events table migration
    - Define schema with company_id, venue_id, title, description, dates, visibility
    - Add date validation constraint (start_date < end_date)
    - Add indexes on company_id, venue_id, visibility, start_date, category, tags (GIN)
    - _Requirements: 21.5_
  
  - [x] 4.5 Create venues table migration
    - Define schema with company_id, name, address, capacity, layout_type, coordinates
    - Add capacity validation constraint
    - Add spatial index on coordinates
    - _Requirements: 21.6_
  
  - [x] 4.6 Create authentication tables migrations
    - Create refresh_tokens table with user_id, token_hash, device_info, expires_at
    - Create sessions table with user_id, device info, last_active_at
    - Create two_factor_auth table with user_id, secret_encrypted, backup_codes
    - Create password_reset_tokens table
    - Create phone_verification_codes table
    - Add appropriate indexes
    - _Requirements: 21.7, 21.8_
  
  - [x] 4.7 Create audit_logs table migration
    - Define immutable audit log schema
    - Add indexes on user_id, resource_type, resource_id, created_at
    - _Requirements: 21.8_
  
  - [x] 4.8 Create invitations table migration
    - Define schema for manager invitations
    - Add indexes on company_id, email, expires_at
    - _Requirements: 21.8_

- [x] 5. Configure Redis for caching and sessions
  - Set up Redix connection pool in application supervision tree
  - Configure Redis URL from environment variables
  - Create cache module with get/set/delete/invalidate functions
  - Implement cache-aside pattern helper functions
  - _Requirements: 17.6, 28.1, 57.1_

- [x] 6. Set up health check and metrics endpoints
  - [x] 6.1 Implement health check endpoint
    - Create /health endpoint that checks database, Redis, Meilisearch connectivity
    - Return 200 for healthy, 503 for unhealthy with detailed status
    - _Requirements: 43.1, 43.2, 43.3, 43.4, 43.5_
  
  - [x] 6.2 Set up Prometheus metrics collection
    - Configure prometheus_ex library
    - Define metrics: http_requests_total, http_request_duration, active_connections, graphql_errors
    - Create /metrics endpoint for Prometheus scraping
    - _Requirements: 43.6, 43.7_
  
  - [x] 6.3 Configure telemetry for request tracking
    - Attach telemetry handlers for Phoenix endpoint, Ecto queries, Oban jobs
    - Log slow queries (>1000ms)
    - Track request duration and status codes
    - _Requirements: 20.5, 74.1, 74.2_

- [x] 7. Set up CI/CD pipeline
  - Create GitHub Actions workflow for linting (Credo, ESLint)
  - Add workflow for running tests on every commit
  - Add workflow for type checking (TypeScript, Dialyzer)
  - Configure test coverage reporting
  - Add workflow for building all applications
  - _Requirements: 51.1, 51.2, 51.3, 51.4_

- [x] 8. Create project documentation
  - Write README.md with project overview and quick start
  - Create STACK.md documenting technology choices
  - Create CONTEXT.md for tracking system state
  - Create AGENTS.md with guidance for AI agents
  - Create ROADMAP.md with phases and changelog
  - _Requirements: 34.1, 34.2, 34.3, 34.4, 34.5_

- [x] 9. Checkpoint - Verify infrastructure setup
  - Ensure docker-compose up starts all services successfully
  - Verify database migrations run without errors
  - Confirm health check endpoint returns 200
  - Validate CI pipeline runs on test commit


### Phase 2: Authentication & Authorization (Weeks 3-4)

- [x] 10. Implement user registration
  - [x] 10.1 Create User schema and changeset with validation
    - Define Ecto schema for users table
    - Implement registration_changeset with email, username, password validation
    - Add password strength validation (min 8 chars, uppercase, lowercase, number)
    - Implement bcrypt password hashing with cost factor 12
    - _Requirements: 1.1, 1.2, 1.5, 1.6_
  
  - [x] 10.2 Write property test for registration
    - **Property 1: Registration creates account with tokens**
    - **Validates: Requirements 1.1, 1.7**
    - Generate random valid emails, usernames, passwords
    - Verify account creation and token return
  
  - [x] 10.3 Write property test for uniqueness constraints
    - **Property 3: Uniqueness constraints are enforced**
    - **Validates: Requirements 1.3, 1.4**
    - Test duplicate email and username rejection
  
  - [x] 10.4 Write unit tests for registration edge cases
    - Test invalid email formats
    - Test short passwords
    - Test missing required fields
    - _Requirements: 1.5, 1.6_

- [x] 11. Implement JWT token generation and validation
  - [x] 11.1 Configure Guardian for JWT authentication
    - Set up Guardian with RS256 algorithm
    - Generate RSA key pair for signing/verification
    - Configure token TTL: 15 minutes for access, 7 days for refresh
    - Define token claims structure with user_id, email, roles
    - _Requirements: 2.5, 2.6, 2.7_
  
  - [x] 11.2 Create token generation functions
    - Implement generate_access_token/1
    - Implement generate_refresh_token/1
    - Store refresh token hash in database with device info
    - _Requirements: 2.7, 2.8_
  
  - [x] 11.3 Write property test for token expiration
    - **Property 8: Token expiration is enforced**
    - **Validates: Requirements 2.5, 2.6**
    - Verify access token expires after 15 minutes
    - Verify refresh token expires after 7 days
  
  - [x] 11.4 Write unit tests for token validation
    - Test valid token verification
    - Test expired token rejection
    - Test invalid signature rejection
    - _Requirements: 18.1, 18.2, 18.3_

- [x] 12. Implement user authentication (login)
  - [x] 12.1 Create authentication context functions
    - Implement authenticate_user/2 with email and password
    - Verify password using Bcrypt.verify_pass
    - Return error for invalid credentials without revealing which field is wrong
    - Create session record on successful authentication
    - _Requirements: 2.1, 2.2, 2.8_
  
  - [x] 12.2 Implement account lockout after failed attempts
    - Track failed login attempts in users table
    - Lock account for 15 minutes after 5 failed attempts
    - Reset counter on successful login
    - _Requirements: 2.3_
  
  - [x] 12.3 Write property test for valid credentials
    - **Property 5: Valid credentials authenticate successfully**
    - **Validates: Requirements 2.1**
    - Test authentication with correct credentials returns tokens
  
  - [x] 12.4 Write property test for invalid credentials
    - **Property 6: Invalid credentials are rejected**
    - **Validates: Requirements 2.2**
    - Test wrong password and non-existent email both return generic error
  
  - [x] 12.5 Write unit tests for account lockout
    - Test lockout after 5 failed attempts
    - Test lockout duration
    - Test counter reset on success
    - _Requirements: 2.3_

- [x] 13. Implement refresh token flow
  - [x] 13.1 Create refresh token mutation
    - Verify refresh token hash exists in database and not expired
    - Generate new access and refresh token pair
    - Invalidate old refresh token
    - Update session last_active_at
    - _Requirements: 3.1, 3.4, 3.5_
  
  - [x] 13.2 Write property test for token refresh round-trip
    - **Property 11: Token refresh round-trip**
    - **Validates: Requirements 3.1, 3.4**
    - Verify new tokens are issued and old refresh token is invalidated
  
  - [x] 13.3 Write unit tests for refresh token errors
    - Test expired refresh token rejection
    - Test invalid refresh token rejection
    - _Requirements: 3.2, 3.3_

- [x] 14. Implement password reset flow
  - [x] 14.1 Create password reset request function
    - Generate secure reset token
    - Store token hash with 1 hour expiration
    - Send reset email via Oban job
    - Rate limit to 3 requests per hour per email
    - _Requirements: 4.1, 4.2, 4.6_
  
  - [x] 14.2 Create password reset confirmation function
    - Verify reset token is valid and not expired
    - Update password with new hash
    - Invalidate all refresh tokens for user
    - Mark reset token as used
    - _Requirements: 4.3, 4.4, 4.5_
  
  - [x] 14.3 Write property test for session invalidation
    - **Property 13: Password reset invalidates sessions**
    - **Validates: Requirements 4.5**
    - Verify all refresh tokens are invalidated after password reset
  
  - [x] 14.4 Write unit tests for password reset
    - Test token expiration
    - Test rate limiting
    - Test invalid token handling
    - _Requirements: 4.2, 4.4, 4.6_

- [x] 15. Implement phone verification with OTP
  - [x] 15.1 Create phone verification request function
    - Generate 6-digit OTP code
    - Store code hash with 10 minute expiration
    - Send SMS via Twilio integration
    - Rate limit to 3 requests per 5 minutes
    - _Requirements: 6.1, 6.2, 6.5, 6.6_
  
  - [x] 15.2 Create phone verification confirmation function
    - Verify OTP code matches hash
    - Mark phone as verified in users table
    - Track verification attempts
    - _Requirements: 6.3, 6.4_
  
  - [x] 15.3 Write property test for phone verification state
    - **Property 26: Phone verification state transition**
    - **Validates: Requirements 6.3**
    - Verify phone_verified is set to true after valid OTP
  
  - [x] 15.4 Write unit tests for OTP validation
    - Test valid OTP acceptance
    - Test invalid OTP rejection
    - Test expired OTP rejection
    - Test rate limiting
    - _Requirements: 6.2, 6.4, 6.5_

- [x] 16. Implement Two-Factor Authentication (2FA)
  - [x] 16.1 Create 2FA setup function
    - Generate TOTP secret using nimble_totp
    - Encrypt secret before storing
    - Generate QR code using eqrcode
    - Generate 10 backup codes
    - Store in two_factor_auth table with enabled=false
    - _Requirements: 5.1, 5.2, 5.6_
  
  - [x] 16.2 Create 2FA verification and enable function
    - Verify TOTP code to confirm setup
    - Set enabled=true in two_factor_auth table
    - _Requirements: 5.3_
  
  - [x] 16.3 Integrate 2FA into login flow
    - Check if user has 2FA enabled after password verification
    - Require TOTP code before issuing tokens
    - Support backup codes as alternative
    - _Requirements: 5.3, 5.4_
  
  - [x] 16.4 Create 2FA disable function
    - Require current password confirmation
    - Delete two_factor_auth record
    - _Requirements: 5.5_
  
  - [x] 16.5 Write property test for 2FA requirement
    - **Property 7: 2FA is required when enabled**
    - **Validates: Requirements 5.3**
    - Verify login fails without TOTP when 2FA enabled
    - Verify login succeeds with valid TOTP
  
  - [x] 16.6 Write unit tests for 2FA flows
    - Test QR code generation
    - Test backup code usage
    - Test invalid TOTP rejection
    - _Requirements: 5.2, 5.4, 5.6_

- [x] 17. Implement OAuth2 integration
  - [x] 17.1 Configure ueberauth with Google and Apple providers
    - Set up ueberauth library
    - Configure Google OAuth strategy
    - Configure Apple Sign-In strategy
    - Store provider credentials in environment variables
    - _Requirements: 1.8, 2.4_
  
  - [x] 17.2 Create OAuth callback handler
    - Exchange authorization code for access token
    - Fetch user profile from provider
    - Create or update user account
    - Link OAuth identity to user
    - Generate ZENY tokens
    - _Requirements: 2.4_
  
  - [x] 17.3 Write unit tests for OAuth flows
    - Test Google OAuth callback
    - Test Apple Sign-In callback
    - Test account creation vs. linking
    - _Requirements: 1.8, 2.4_

- [x] 18. Implement Role-Based Access Control (RBAC)
  - [x] 18.1 Create authorization context module
    - Define role hierarchy: SUPERADMIN > SUPPORT > USER
    - Define company-scoped roles: COMPANY_ADMIN, MANAGER
    - Implement has_role?/2 function
    - Implement has_permission?/3 function with company context
    - _Requirements: 7.1, 7.2, 7.5_
  
  - [x] 18.2 Create GraphQL authorization middleware
    - Implement Absinthe middleware for role checking
    - Extract user and roles from context
    - Verify required role/permission before resolver execution
    - Return authorization error if check fails
    - _Requirements: 7.6, 7.7_
  
  - [x] 18.3 Write property test for authorization enforcement
    - **Property 10: Authorization checks are enforced**
    - **Validates: Requirements 7.6, 7.7**
    - Test users without required role are denied
    - Test users with required role are allowed
  
  - [x] 18.4 Write unit tests for RBAC
    - Test role hierarchy
    - Test company-scoped permissions
    - Test multiple company roles
    - _Requirements: 7.3, 7.4, 7.5_

- [x] 19. Implement session management
  - [x] 19.1 Create session tracking functions
    - Create session on login with device info
    - Update last_active_at on API requests
    - List active sessions for user
    - Revoke session and invalidate refresh token
    - _Requirements: 37.1, 37.2, 37.3, 37.4_
  
  - [x] 19.2 Implement session cleanup
    - Create Oban job to delete sessions inactive >30 days
    - Limit to 10 active sessions per user, revoke oldest
    - _Requirements: 37.6, 37.7_
  
  - [x] 19.3 Write property test for session revocation
    - **Property 14: Session revocation invalidates tokens**
    - **Validates: Requirements 37.4**
    - Verify refresh token is invalid after session revocation
  
  - [x] 19.4 Write unit tests for session management
    - Test session creation with device info
    - Test session listing
    - Test session revocation
    - Test automatic cleanup
    - _Requirements: 37.1, 37.2, 37.6, 37.7_

- [x] 20. Create GraphQL authentication schema
  - Define AuthPayload, TwoFactorSetup types
  - Define RegisterInput, LoginInput, OAuthLoginInput types
  - Create register, login, loginWithOAuth, refreshToken mutations
  - Create logout, requestPasswordReset, resetPassword mutations
  - Create enable2FA, verify2FA, disable2FA mutations
  - Create sendPhoneVerification, verifyPhone mutations
  - _Requirements: 35.1, 35.2, 35.3_

- [x] 21. Checkpoint - Verify authentication system
  - Test user registration end-to-end
  - Test login with email/password
  - Test token refresh flow
  - Test password reset flow
  - Test 2FA setup and login
  - Test OAuth login with Google
  - Verify all authentication tests pass


### Phase 3: User & Company Management (Weeks 5-6)

- [x] 22. Implement user profile management
  - [x] 22.1 Create profile update functions
    - Implement update_profile/2 with username, email, language, theme, preferences
    - Validate username uniqueness on update
    - Require email verification for email changes
    - _Requirements: 8.1, 8.2, 8.4_
  
  - [x] 22.2 Create profile query resolvers
    - Implement currentUser query
    - Implement user(id) query with authorization
    - Include company roles in user response
    - _Requirements: 35.2_
  
  - [x] 22.3 Write property test for username uniqueness
    - **Property 25: Username uniqueness on update**
    - **Validates: Requirements 8.1**
    - Test duplicate username rejection on update
    - Test unique username acceptance
  
  - [x] 22.4 Write unit tests for profile updates
    - Test language preference update
    - Test theme preference update
    - Test notification preferences update
    - _Requirements: 8.4, 29.7, 30.7_

- [x] 23. Implement file upload and storage
  - [x] 23.1 Configure ExAws for S3-compatible storage
    - Set up ExAws with S3 adapter
    - Configure bucket, region, credentials from environment
    - Create storage module with upload/delete functions
    - _Requirements: 42.4, 42.6_
  
  - [x] 23.2 Implement avatar upload
    - Accept file upload in GraphQL mutation
    - Validate file type (JPEG, PNG, WebP) and size (max 5MB)
    - Generate unique filename with UUID
    - Upload to S3 with public-read ACL
    - Return CDN URL
    - Delete old avatar if exists
    - _Requirements: 8.3, 42.1, 42.2, 42.3, 42.7_
  
  - [x] 23.3 Create image processing worker
    - Create Oban worker for image processing
    - Resize avatar to 400x400
    - Generate variants: thumbnail (100x100), small (200x200), medium (400x400)
    - Convert to WebP format
    - Strip EXIF metadata
    - Upload all variants to S3
    - _Requirements: 64.1, 64.2, 64.4, 64.5_
  
  - [x] 23.4 Write property test for file validation
    - **Property 18: File type validation**
    - **Property 19: File size validation**
    - **Validates: Requirements 8.3, 42.2, 42.3**
    - Test invalid file types are rejected
    - Test oversized files are rejected
  
  - [x] 23.5 Write property test for image processing
    - **Property 32: Image processing generates variants**
    - **Property 33: Image aspect ratio preservation**
    - **Validates: Requirements 64.1, 64.4**
    - Verify all variants are generated
    - Verify aspect ratio is maintained
  
  - [x] 23.6 Write unit tests for file upload
    - Test successful upload flow
    - Test old file deletion
    - Test CDN URL generation
    - _Requirements: 42.4, 42.6, 42.7_

- [x] 24. Implement account deletion and data export
  - [x] 24.1 Create data export function
    - Generate JSON export of all user data
    - Include profile, companies, events, audit logs
    - Create Oban job for async generation
    - Upload export file to S3 with signed URL
    - Send email with download link
    - _Requirements: 9.1, 9.2_
  
  - [x] 24.2 Create account deletion function
    - Require password confirmation
    - Check for active tickets or pending transactions
    - Anonymize user data (keep audit logs)
    - Delete refresh tokens and sessions
    - Send confirmation email
    - _Requirements: 9.3, 9.4, 9.5, 9.6, 9.7_
  
  - [x] 24.3 Write unit tests for GDPR compliance
    - Test data export completeness
    - Test account deletion anonymization
    - Test audit log retention
    - _Requirements: 9.1, 9.4, 9.5_

- [x] 25. Implement company creation and management
  - [x] 25.1 Create Company schema and context
    - Define Ecto schema for companies table
    - Implement create_company/2 function
    - Validate required fields: name, contact_email
    - Assign creator as COMPANY_ADMIN
    - _Requirements: 10.1, 10.2, 10.7_
  
  - [x] 25.2 Create company update functions
    - Implement update_company/2 with authorization check
    - Allow updating name, description, contact_email, website, settings
    - _Requirements: 10.3, 10.4_
  
  - [x] 25.3 Implement company logo upload
    - Similar to avatar upload but with different size limits (max 10MB)
    - Support JPEG, PNG, WebP, SVG formats
    - Generate variants: small (200x200), medium (400x400), large (800x800)
    - _Requirements: 10.5, 10.6_
  
  - [x] 25.4 Write property test for company creation
    - **Property 23: Company creation assigns admin role**
    - **Validates: Requirements 10.1**
    - Verify user_company_role record is created with COMPANY_ADMIN
  
  - [x] 25.5 Write unit tests for company management
    - Test company creation
    - Test company update authorization
    - Test logo upload
    - _Requirements: 10.1, 10.2, 10.3, 10.5_

- [x] 26. Implement manager invitation system
  - [x] 26.1 Create invitation functions
    - Implement invite_manager/3 with company_id, email, role
    - Generate secure invitation token
    - Store invitation with 7-day expiration
    - Send invitation email via Oban job
    - _Requirements: 11.1, 11.2_
  
  - [x] 26.2 Create invitation acceptance function
    - Verify invitation token is valid and not expired
    - Create user_company_role record
    - Handle existing users vs. new registrations
    - Mark invitation as accepted
    - _Requirements: 11.3, 11.4, 11.5_
  
  - [x] 26.3 Create manager removal function
    - Verify COMPANY_ADMIN role for requester
    - Delete user_company_role record for target user and company
    - _Requirements: 11.7_
  
  - [x] 26.4 Write property test for invitation acceptance
    - **Property 24: Invitation acceptance creates role assignment**
    - **Validates: Requirements 11.3**
    - Verify user_company_role is created on acceptance
  
  - [x] 26.5 Write unit tests for invitation system
    - Test invitation creation
    - Test invitation expiration
    - Test acceptance for existing user
    - Test acceptance for new user
    - Test manager removal
    - _Requirements: 11.1, 11.2, 11.3, 11.4, 11.5, 11.7_

- [x] 27. Implement audit logging
  - [x] 27.1 Create audit log context module
    - Implement log/5 function with user_id, action, resource_type, resource_id, metadata
    - Store audit logs in immutable table
    - _Requirements: 27.1, 27.2_
  
  - [x] 27.2 Add audit logging to sensitive operations
    - Log user registration, login, logout
    - Log password changes and resets
    - Log role assignments and changes
    - Log company creation and updates
    - Log account deletion requests
    - Log 2FA enable/disable
    - _Requirements: 27.3_
  
  - [x] 27.3 Create audit log query functions
    - Implement query with filters: user_id, resource_type, action, date range
    - Restrict access to SUPERADMIN and SUPPORT roles
    - Implement pagination
    - _Requirements: 27.6_
  
  - [x] 27.4 Write property test for audit log immutability
    - **Property 37: Audit logs are immutable**
    - **Validates: Requirements 27.4**
    - Verify audit log entries cannot be updated or deleted
  
  - [x] 27.5 Write property test for audit log fields
    - **Property 36: Audit logs contain required fields**
    - **Validates: Requirements 27.2**
    - Verify all required fields are present
  
  - [x] 27.6 Write unit tests for audit logging
    - Test log creation
    - Test query with filters
    - Test access control
    - Test retention
    - _Requirements: 27.2, 27.3, 27.5, 27.6_

- [x] 28. Create GraphQL schema for users and companies
  - Define User, Company, CompanyRole, Session types
  - Define NotificationPreferences type
  - Create updateProfile, uploadAvatar, deleteAccount, exportData mutations
  - Create createCompany, updateCompany, uploadCompanyLogo mutations
  - Create inviteManager, acceptInvitation, removeManager mutations
  - Create mySessions query and revokeSession mutation
  - _Requirements: 35.1, 35.2, 35.3_

- [x] 29. Checkpoint - Verify user and company management
  - Test profile updates end-to-end
  - Test avatar upload and processing
  - Test company creation and management
  - Test manager invitation flow
  - Test audit logging for all operations
  - Verify all tests pass


### Phase 4: Event & Venue Management (Week 7)

- [x] 30. Implement venue management
  - [x] 30.1 Create Venue schema and context
    - Define Ecto schema for venues table
    - Implement create_venue/2 with company_id and venue data
    - Validate required fields: name, address
    - Validate capacity is positive integer if specified
    - _Requirements: 14.1, 14.2, 14.3_

  - [x] 30.2 Create venue update and delete functions
    - Implement update_venue/2 with authorization check
    - Implement delete_venue/1 with authorization check
    - Verify user has MANAGER or COMPANY_ADMIN role for company
    - _Requirements: 14.5_

  - [x] 30.3 Create venue query resolvers
    - Implement venue(id) query
    - Implement venues query with company_id filter and pagination
    - _Requirements: 14.6, 35.2_

  - [x] 30.4 Write property test for venue capacity validation
    - **Property 27: Venue capacity validation**
    - **Validates: Requirements 14.3**
    - Test positive capacity is accepted
    - Test non-positive capacity is rejected

  - [x] 30.5 Write unit tests for venue management
    - Test venue creation
    - Test venue update authorization
    - Test venue deletion
    - Test venue reuse across events
    - _Requirements: 14.1, 14.2, 14.5, 14.6_

- [x] 31. Implement event management
  - [x] 31.1 Create Event schema and context
    - Define Ecto schema for events table
    - Implement create_event/2 with company_id and event data
    - Validate required fields: title, start_date, end_date, venue
    - Validate start_date < end_date
    - Set initial visibility to draft
    - _Requirements: 12.1, 12.2, 12.3, 12.5_
  
  - [x] 31.2 Create event update function
    - Implement update_event/2 with authorization check
    - Allow updating title, description, category, tags, dates, venue
    - Verify user has MANAGER or COMPANY_ADMIN role for company
    - _Requirements: 12.4, 12.6, 12.7_
  
  - [x] 31.3 Implement event visibility management
    - Create publish_event/1 to change visibility to published
    - Create archive_event/1 to change visibility to archived
    - Verify authorization for visibility changes
    - Record visibility changes in audit log
    - _Requirements: 13.1, 13.3, 13.4, 13.5, 13.7_
  
  - [x] 31.4 Create event delete function
    - Implement delete_event/1 with authorization check
    - Verify user has MANAGER or COMPANY_ADMIN role
    - _Requirements: 13.5_
  
  - [x] 31.5 Write property test for date validation
    - **Property 22: Date range validation**
    - **Validates: Requirements 12.3**
    - Test start_date after end_date is rejected
    - Test valid date range is accepted
  
  - [x] 31.6 Write property test for draft visibility
    - **Property 28: Draft events are hidden from public**
    - **Validates: Requirements 13.2**
    - Verify draft events don't appear in public listings
  
  - [x] 31.7 Write property test for published visibility
    - **Property 29: Published events are discoverable**
    - **Validates: Requirements 13.3, 15.1**
    - Verify published events appear in public listings
  
  - [x] 31.8 Write property test for visibility transitions
    - **Property 30: Event visibility transitions**
    - **Validates: Requirements 13.3, 13.4**
    - Test draft → published → archived transitions
  
  - [x] 31.9 Write unit tests for event management
    - Test event creation
    - Test event update
    - Test visibility changes
    - Test authorization checks
    - _Requirements: 12.1, 12.2, 12.4, 13.3, 13.4, 13.5_

- [x] 32. Implement event listing and filtering
  - [x] 32.1 Create event query resolvers
    - Implement event(id) query
    - Implement events query with filters: company_id, category, date range, visibility
    - Filter by visibility: only published for public, all for managers
    - Implement pagination with limit and offset
    - _Requirements: 15.1, 15.2, 15.4, 15.5, 15.6_
  
  - [x] 32.2 Add event sorting
    - Support sorting by start_date and relevance
    - Default to start_date ascending
    - _Requirements: 15.4_
  
  - [x] 32.3 Write unit tests for event queries
    - Test public event listing (only published)
    - Test manager event listing (includes drafts)
    - Test filtering by category
    - Test filtering by date range
    - Test pagination
    - _Requirements: 15.1, 15.2, 15.3, 15.5, 15.6_

- [x] 33. Create GraphQL schema for events and venues
  - Define Event, Venue, EventConnection, VenueConnection types
  - Define EventVisibility, VenueLayoutType enums
  - Define CreateEventInput, UpdateEventInput, CreateVenueInput, UpdateVenueInput types
  - Create createEvent, updateEvent, publishEvent, archiveEvent, deleteEvent mutations
  - Create createVenue, updateVenue, deleteVenue mutations
  - Create event, events, venue, venues queries
  - _Requirements: 35.1, 35.2, 35.3, 35.5_

- [x] 34. Checkpoint - Verify event and venue management
  - Test venue creation and management
  - Test event creation with venue association
  - Test event visibility transitions
  - Test event filtering and pagination
  - Test authorization for all operations
  - Verify all tests pass


### Phase 5: Search & Discovery (Week 8)

- [x] 35. Integrate Meilisearch for event search
  - [x] 35.1 Configure Meilisearch client
    - Set up Meilisearch library
    - Configure connection URL and master key from environment
    - Create search context module
    - _Requirements: 56.1_
  
  - [x] 35.2 Configure event search index
    - Define searchable attributes: title, description, category, tags
    - Define filterable attributes: category, visibility, company_id, start_date
    - Define sortable attributes: start_date, created_at
    - Configure ranking rules and synonyms
    - _Requirements: 56.4, 56.5_
  
  - [x] 35.3 Implement event indexing
    - Create index_event/1 function to add event to search index
    - Index events when published
    - Remove events from index when archived
    - _Requirements: 56.2, 56.3_
  
  - [x] 35.4 Implement search query function
    - Create search/2 function with query string and filters
    - Build filter expressions for category, date range, visibility
    - Support pagination with limit and offset
    - Return results within 100ms
    - _Requirements: 56.4, 56.5, 56.6_
  
  - [x] 35.5 Implement search index synchronization
    - Create Oban job to sync search index with database on startup
    - Handle search service unavailability gracefully (fallback to database)
    - _Requirements: 56.7, 68.2_
  
  - [x] 35.6 Write unit tests for search functionality
    - Test event indexing on publish
    - Test event removal on archive
    - Test full-text search
    - Test filtering by category and date
    - Test search performance (<100ms)
    - _Requirements: 56.2, 56.3, 56.4, 56.5, 56.6_

- [x] 36. Add search to GraphQL API
  - Update events query to support search parameter
  - Use Meilisearch when search query provided
  - Fall back to database query when search unavailable
  - Return consistent result format
  - _Requirements: 15.3, 56.4_

- [x] 37. Checkpoint - Verify search functionality
  - Test event search with various queries
  - Test search filters and sorting
  - Test search performance under load
  - Test graceful degradation when Meilisearch unavailable
  - Verify all tests pass


### Phase 6: Frontend Applications (Weeks 9-11)

- [x] 38. Set up shared packages
  - [x] 38.1 Create @zeny/ui package
    - Initialize package with TypeScript and React
    - Set up TailwindCSS and shadcn/ui
    - Create base components: Button, Input, Card, Dialog, Form
    - Export components with consistent styling
    - _Requirements: 31.3_
  
  - [x] 38.2 Create @zeny/types package
    - Define TypeScript interfaces for domain models: User, Company, Event, Venue
    - Define utility types and enums
    - Export all types
    - _Requirements: 31.4_
  
  - [x] 38.3 Create @zeny/api-client package
    - Set up GraphQL Code Generator
    - Configure to generate types from schema
    - Generate React hooks for queries and mutations
    - Create Apollo Client configuration
    - _Requirements: 31.5, 48.1, 48.2, 48.3_
  
  - [x] 38.4 Create @zeny/config package
    - Create shared ESLint configuration
    - Create shared Prettier configuration
    - Create shared TypeScript configuration
    - _Requirements: 31.6_

- [x] 39. Build Next.js web platform
  - [x] 39.1 Initialize Next.js application
    - Create Next.js 14+ app in apps/web
    - Configure App Router with route groups
    - Set up TailwindCSS and import @zeny/ui components
    - Configure TypeScript
    - _Requirements: 46.1_
  
  - [x] 39.2 Implement authentication flows
    - Create login page with email/password form
    - Create registration page
    - Create forgot password page
    - Implement OAuth login buttons (Google, Apple)
    - Store access tokens in memory, refresh tokens in HttpOnly cookies
    - Implement automatic token refresh
    - _Requirements: 46.1, 46.2, 46.3, 46.4, 46.5_
  
  - [x] 39.3 Create Apollo Client setup
    - Configure Apollo Client with auth link
    - Implement token refresh on authentication errors
    - Set up error handling
    - _Requirements: 48.4_
  
  - [x] 39.4 Build event browsing pages
    - Create public events listing page with search and filters
    - Create event detail page
    - Implement pagination
    - Add category and date filters
    - _Requirements: 15.1, 15.2, 15.3_
  
  - [x] 39.5 Build user profile pages
    - Create profile page with edit form
    - Implement avatar upload with preview
    - Add language and theme preferences
    - Add notification preferences
    - Show active sessions with revoke option
    - _Requirements: 8.1, 8.2, 8.3, 8.4, 8.6, 8.7_
  
  - [x] 39.6 Build company management pages
    - Create company creation page
    - Create company detail page with edit form
    - Implement logo upload
    - Add manager invitation form
    - Show list of managers with remove option
    - _Requirements: 10.1, 10.3, 10.5, 11.1, 11.7_
  
  - [x] 39.7 Build event management pages
    - Create event creation page
    - Create event edit page
    - Add publish/archive buttons
    - Show event visibility status
    - _Requirements: 12.1, 12.4, 13.3, 13.4_
  
  - [x] 39.8 Write component tests
    - Test authentication forms
    - Test event cards and listings
    - Test profile forms
    - Test company management forms
    - _Requirements: 50.6_

- [x] 40. Build consumer mobile app (Expo)
  - [x] 40.1 Initialize Expo application
    - Create Expo app in apps/mobile-user (was consumer-app in spec)
    - Configure Expo Router for navigation
    - Set up TypeScript
    - Import @zeny/ui components (adapt for React Native)
    - _Requirements: 45.1_
  
  - [x] 40.2 Implement mobile authentication
    - Create login screen
    - Create registration screen
    - Implement OAuth (Google, Apple Sign-In) — deferred to post-MVP
    - Store tokens in Expo SecureStore
    - Implement automatic token refresh
    - Send device info during authentication — deferred to post-MVP
    - _Requirements: 45.1, 45.2, 45.3, 45.4, 45.5, 45.7_
  
  - [x] 40.3 Build event browsing screens
    - Create home screen with event listings
    - Create search screen with filters
    - Create event detail screen
    - Implement pull-to-refresh
    - _Requirements: 15.1, 15.2_
  
  - [x] 40.4 Build user profile screens
    - Create profile screen with edit form
    - Implement avatar upload from camera/gallery
    - Add preferences management
    - _Requirements: 8.1, 8.3, 8.4_
  
  - [x] 40.5 Write integration tests
    - Test authentication flow (token-store unit tests)
    - Test event browsing (HomeScreen with MockedProvider)
    - Test profile management
    - _Requirements: 50.6_

- [x] 41. Build manager mobile app (Expo)
  - [x] 41.1 Initialize Expo application
    - Create Expo app in apps/mobile-manager
    - Configure Expo Router
    - Set up TypeScript
    - Import @zeny/ui components
    - _Requirements: 45.1_
  
  - [x] 41.2 Implement mobile authentication
    - Login screen with email/password form
    - Tokens stored in Expo SecureStore (Keychain/Keystore)
    - Zustand auth store with loadTokens/setTokens/clearTokens
    - Auto-redirect on load based on token presence
    - _Requirements: 45.1, 45.2, 45.3, 45.4_
  
  - [x] 41.3 Build event management screens
    - Events list screen (all company events: draft/published/archived)
    - Event detail screen with inline edit form
    - Publish/archive actions with confirmation dialogs
    - Create event screen with date + venue fields
    - QR code scanner deferred to Phase 8 (scanner runtime)
    - _Requirements: 12.1, 12.4, 13.3, 13.4_
  
  - [x] 41.4 Build company management screens
    - Company detail screen with info + manager list
    - Manager list with role badges
    - _Requirements: 10.3_

- [x] 42. Build backoffice application
  - [x] 42.1 Initialize Next.js backoffice app
    - Create Next.js app in apps/backoffice
    - Configure App Router
    - Set up TailwindCSS
    - _Requirements: 47.1_
  
  - [x] 42.2 Implement backoffice authentication
    - Require SUPERADMIN or SUPPORT role
    - Redirect unauthorized users
    - _Requirements: 47.1, 47.2_
  
  - [x] 42.3 Build user management interface
    - Create users list with search and filters
    - Create user detail page
    - Add role assignment interface
    - _Requirements: 47.3_
  
  - [x] 42.4 Build company management interface
    - Create companies list
    - Create company detail page
    - Show company managers
    - _Requirements: 47.4_
  
  - [x] 42.5 Build audit log viewer
    - Create audit logs page with filters
    - Support filtering by user, resource, action, date
    - Implement pagination
    - _Requirements: 47.5_
  
  - [x] 42.6 Build system health dashboard
    - Show health check status
    - Display metrics: request count, response time, error rate
    - Show active connections
    - _Requirements: 47.6_

- [x] 43. Implement accessibility features
  - [x] 43.1 Add semantic HTML to web platform
    - Use proper heading hierarchy
    - Use semantic elements (nav, main, article, etc.)
    - _Requirements: 49.1_
  
  - [x] 43.2 Add ARIA labels and alt text
    - Add alt text to all images
    - Add ARIA labels where semantic HTML insufficient
    - _Requirements: 49.2, 49.6_
  
  - [x] 43.3 Implement keyboard navigation
    - Ensure all interactive elements are keyboard accessible
    - Add visible focus indicators
    - _Requirements: 49.3, 49.5_
  
  - [x] 43.4 Verify color contrast
    - Check all text meets WCAG AA contrast ratios
    - Test with dark and light themes
    - _Requirements: 49.4_
  
  - [x] 43.5 Add screen reader support to mobile apps
    - Test with VoiceOver (iOS) and TalkBack (Android)
    - Add accessibility labels to all interactive elements
    - _Requirements: 49.7_

- [x] 44. Checkpoint - Verify frontend applications
  - Test web platform authentication and navigation
  - Test consumer app on iOS and Android
  - Test manager app on iOS and Android
  - Test backoffice access control
  - Verify accessibility compliance
  - Ensure all tests pass


### Phase 7: Background Jobs & Notifications (Week 12)

- [x] 45. Configure Oban job queue
  - [x] 45.1 Set up Oban in application
    - Add Oban to supervision tree
    - Configure queues: default, emails, webhooks, notifications, images, exports
    - Configure queue concurrency limits
    - Set up Oban plugins: Pruner, Cron
    - _Requirements: 40.1, 40.2_
  
  - [x] 45.2 Create scheduled jobs
    - Schedule cleanup of expired tokens (daily at 2 AM)
    - Schedule cleanup of expired sessions (daily at 3 AM)
    - Schedule database backup (weekly on Sunday at 4 AM)
    - _Requirements: 37.6_

- [x] 46. Implement email infrastructure
  - [x] 46.1 Configure email service
    - Set up Swoosh for email sending
    - Configure SMTP settings from environment
    - Use Mailhog for development
    - Integrate production email service (SendGrid, AWS SES, etc.)
    - _Requirements: 41.1, 41.2_
  
  - [x] 46.2 Create email templates
    - Design welcome email template
    - Design password reset email template
    - Design invitation email template
    - Design account deletion confirmation template
    - Use consistent branding and styling
    - _Requirements: 41.3, 41.4_
  
  - [x] 46.3 Create email sending workers
    - Create SendEmailWorker for async email sending
    - Support email types: welcome, password_reset, invitation, account_deletion
    - Implement retry logic with exponential backoff
    - Track email delivery status
    - _Requirements: 40.3, 40.5, 41.7_
  
  - [x] 46.4 Implement unsubscribe functionality
    - Add unsubscribe links to notification emails
    - Create unsubscribe handler
    - Respect user email preferences
    - _Requirements: 41.5, 41.6, 62.6_
  
  - [x] 46.5 Write unit tests for email sending
    - Test email template rendering
    - Test email job enqueueing
    - Test retry logic
    - _Requirements: 41.3, 40.5_

- [x] 47. Implement SMS notifications
  - [x] 47.1 Configure Twilio integration
    - Set up ExTwilio library
    - Configure account SID, auth token, phone number from environment
    - _Requirements: 6.6_
  
  - [x] 47.2 Create SMS sending worker
    - Create SendSMSWorker for async SMS sending
    - Support international phone numbers (E.164 format)
    - Implement retry logic
    - _Requirements: 6.6, 6.7, 40.5_
  
  - [x] 47.3 Write unit tests for SMS sending
    - Test SMS job enqueueing
    - Test phone number formatting
    - Test retry logic
    - _Requirements: 6.6, 6.7_

- [x] 48. Implement webhook processing
  - [x] 48.1 Create REST webhook endpoints
    - Create WebhookController with endpoints for each provider
    - Support providers: Stripe, Redsys, PayPal, Revolut, Google Pay, Apple Pay
    - _Requirements: 19.1, 38.10_
  
  - [x] 48.2 Implement webhook signature verification
    - Verify webhook signatures using provider-specific secrets
    - Return 401 for invalid signatures
    - _Requirements: 19.2, 19.3_
  
  - [x] 48.3 Create webhook processing workers
    - Create ProcessWebhookWorker for async processing
    - Enqueue webhook jobs immediately after verification
    - Implement retry logic with exponential backoff
    - Log all webhook events
    - _Requirements: 19.4, 19.5, 19.6_
  
  - [x] 48.4 Write unit tests for webhook processing
    - Test signature verification for each provider
    - Test webhook job enqueueing
    - Test retry logic
    - _Requirements: 19.2, 19.3, 19.4, 19.5_

- [x] 49. Implement notification preferences
  - [x] 49.1 Add notification preferences to user profile
    - Store preferences in users.notification_preferences JSONB field
    - Support channels: email, push, SMS
    - Support types: account, events, marketing
    - _Requirements: 62.1, 62.2_
  
  - [x] 49.2 Create notification preference update function
    - Validate and save notification preferences
    - _Requirements: 62.4_
  
  - [x] 49.3 Respect preferences when sending notifications
    - Check user preferences before sending email/SMS/push
    - Honor global unsubscribe for marketing
    - _Requirements: 62.5, 62.6, 62.7_
  
  - [x] 49.4 Write unit tests for notification preferences
    - Test preference updates
    - Test preference enforcement
    - Test unsubscribe handling
    - _Requirements: 62.4, 62.5, 62.6_

- [x] 50. Implement image processing jobs
  - Create ImageProcessingWorker (already created in Phase 3)
  - Ensure all image uploads trigger processing jobs
  - Monitor job success/failure rates
  - _Requirements: 64.1, 64.2, 64.7_

- [x] 51. Checkpoint - Verify background jobs and notifications
  - Test email sending for all templates
  - Test SMS sending
  - Test webhook processing
  - Test image processing
  - Test scheduled jobs execution
  - Verify job retry logic
  - Ensure all tests pass


### Phase 8: Security Hardening (Week 13)

- [x] 52. Implement rate limiting
  - [x] 52.1 Configure Hammer for distributed rate limiting
    - Set up Hammer library with Redis backend
    - Configure rate limit tiers for different endpoint types
    - _Requirements: 17.6_
  
  - [x] 52.2 Create rate limiting plug
    - Implement RateLimit plug with configurable limits
    - Identify users by user_id or IP address
    - Return 429 with Retry-After header when limit exceeded
    - Add rate limit headers to responses
    - _Requirements: 17.1, 17.2, 17.3, 17.7_
  
  - [x] 52.3 Apply rate limits to endpoints
    - General API: 100/min unauthenticated, 1000/min authenticated
    - Authentication: 5/15min
    - Password reset: 3/hour
    - Phone verification: 3/5min
    - File upload: 10/min authenticated
    - Search: 30/min unauthenticated, 100/min authenticated
    - _Requirements: 17.1, 17.2, 17.4, 17.5_
  
  - [x] 52.4 Write property test for rate limiting
    - **Property 39: Rate limiting enforces limits**
    - **Validates: Requirements 17.1, 17.2, 17.3**
    - Test exceeding rate limit returns 429
    - Test requests within limit succeed
  
  - [x] 52.5 Write unit tests for rate limiting
    - Test different rate limit tiers
    - Test IP-based vs user-based limiting
    - Test Retry-After header
    - _Requirements: 17.1, 17.2, 17.3, 17.4, 17.5_

- [x] 53. Implement anti-scraping measures
  - [x] 53.1 Add honeypot fields to forms
    - Add hidden fields to registration and other forms
    - Silently reject submissions with honeypot filled
    - _Requirements: 26.1, 26.2_
  
  - [x] 53.2 Create bot detection plug
    - Validate User-Agent headers
    - Block suspicious patterns (curl, wget, scrapy, etc.)
    - _Requirements: 26.3_
  
  - [x] 53.3 Monitor for suspicious access patterns
    - Track rapid sequential requests
    - Alert on bulk data extraction attempts
    - Implement temporary IP blocking
    - _Requirements: 26.6, 26.7_
  
  - [x] 53.4 Write unit tests for anti-scraping
    - Test honeypot rejection
    - Test bot User-Agent blocking
    - Test rate limiting integration
    - _Requirements: 26.1, 26.2, 26.3, 26.4_

- [x] 54. Implement input validation and sanitization
  - [x] 54.1 Create comprehensive validation rules
    - Email validation using RFC 5322 format
    - Phone validation using E.164 format
    - URL validation
    - Password strength validation
    - _Requirements: 61.1, 61.2, 61.5, 61.6, 61.7_
  
  - [x] 54.2 Create string sanitization module
    - Remove control characters and null bytes
    - Limit string lengths
    - Sanitize HTML input with whitelist
    - _Requirements: 22.4, 61.4, 69.5_
  
  - [x] 54.3 Implement request validation
    - Validate Content-Type headers
    - Reject invalid JSON payloads
    - Limit request body size to 10MB
    - Validate GraphQL query structure
    - _Requirements: 69.1, 69.2, 69.3, 69.4_
  
  - [x] 54.4 Write property test for input sanitization
    - **Property 34: Sanitization removes malicious input**
    - **Validates: Requirements 22.4, 61.4**
    - Test control characters are removed
    - Test null bytes are removed
  
  - [x] 54.5 Write property tests for validation
    - **Property 16: Email format validation**
    - **Property 17: Phone format validation**
    - **Property 20: Request body size limit**
    - **Validates: Requirements 61.5, 61.6, 69.3**
  
  - [x] 54.6 Write unit tests for validation
    - Test email format validation
    - Test phone format validation
    - Test URL validation
    - Test password strength validation
    - _Requirements: 61.5, 61.6, 61.7_

- [x] 55. Implement security headers
  - [x] 55.1 Create security headers plug
    - Set Content-Security-Policy header
    - Set X-Content-Type-Options: nosniff
    - Set X-Frame-Options: DENY
    - Set X-XSS-Protection: 1; mode=block
    - Set Referrer-Policy: strict-origin-when-cross-origin
    - Set Strict-Transport-Security with max-age 31536000
    - _Requirements: 23.1, 23.5, 23.6, 25.4_
  
  - [x] 55.2 Write unit tests for security headers
    - Test all security headers are set
    - Test CSP policy is correct
    - Test HSTS header
    - _Requirements: 23.1, 23.5, 23.6, 25.4_

- [x] 56. Implement HTTPS and transport security
  - [x] 56.1 Configure SSL/TLS in Phoenix
    - Configure HTTPS endpoint with strong cipher suite
    - Support TLS 1.2 and 1.3 only
    - Redirect HTTP to HTTPS
    - _Requirements: 25.1, 25.2, 25.4, 25.5_
  
  - [x] 56.2 Configure SSL certificates
    - Use valid certificates from trusted CA
    - Set up automatic certificate renewal
    - _Requirements: 25.6, 25.7_

- [x] 57. Implement file upload security
  - [x] 57.1 Validate file MIME types
    - Check file content matches declared MIME type
    - Reject executable files
    - _Requirements: 23.4, 69.6_
  
  - [x] 57.2 Scan uploaded files
    - Implement malware signature scanning
    - Reject suspicious files
    - _Requirements: 69.7_
  
  - [x] 57.3 Write property test for MIME validation
    - **Property 21: MIME type validation**
    - **Validates: Requirements 69.6**
    - Test mismatched MIME types are rejected
  
  - [x] 57.4 Write unit tests for file security
    - Test MIME type validation
    - Test executable file rejection
    - _Requirements: 23.4, 69.6_

- [x] 58. Implement secrets management
  - [x] 58.1 Configure environment-based secrets
    - Load all secrets from environment variables
    - Never commit secrets to version control
    - Provide .env.example templates
    - _Requirements: 72.1_
  
  - [x] 58.2 Set up secrets management service for production
    - Integrate with AWS Secrets Manager or HashiCorp Vault
    - Implement secret rotation
    - Encrypt secrets at rest
    - _Requirements: 72.2, 72.3, 72.4_
  
  - [x] 58.3 Implement secret access auditing
    - Log secret access (without logging secret values)
    - Limit access based on role
    - _Requirements: 72.5, 72.6_
  
  - [x] 58.4 Sanitize secrets from logs and errors
    - Never log passwords, tokens, API keys
    - Redact secrets from error messages
    - _Requirements: 20.7, 72.7_

- [x] 59. Implement SQL injection prevention
  - Verify all database queries use parameterized queries (Ecto handles this)
  - Audit codebase for raw SQL queries
  - Use Ecto changesets for all data validation
  - _Requirements: 22.1, 22.2, 22.3, 22.4, 22.5_

- [x] 60. Implement XSS protection
  - Verify React escapes all user content by default
  - Sanitize HTML input with DOMPurify on frontend
.
  - Set CSP headers (already done in task 55.1)
  - _Requirements: 23.1, 23.78bvVV 2, 23.3_

- [x] 61. Implement CSRF protection
  - Use SameSite cookies for web platform
  - Token-based auth for mobile apps (not vulnerable to CSRF)
  - _Requirements: 24.1, 24.7_

- [x] 62. Checkpoint - Verify security hardening
  - Test rate limiting on all endpoints
  - Test anti-scraping measures
  - Test input validation and sanitization
  - Test security headers
  - Test file upload security
  - Verify secrets are not exposed
  - Run security audit
  - Ensure all tests pass


### Phase 9: Monitoring & Observability (Week 14)

- [x] 63. Implement structured logging
  - [x] 63.1 Configure JSON logging format
    - Set up Logger with JSON formatter
    - Include metadata: request_id, user_id, company_id
    - Log at appropriate levels: debug, info, warn, error
    - _Requirements: 53.1, 53.3_
  
  - [x] 63.2 Implement request ID tracking
    - Create RequestId plug to generate or extract request ID
    - Add request ID to all log entries
    - Include request ID in response headers
    - _Requirements: 53.2_
  
  - [x] 63.3 Configure log retention
    - Set up centralized logging service (Datadog, New Relic, CloudWatch)
    - Retain logs for 90 days minimum
    - _Requirements: 53.7_
  
  - [x] 63.4 Write unit tests for logging
    - Test request ID generation
    - Test log metadata inclusion
    - Test sensitive data redaction
    - _Requirements: 20.7, 53.2_

- [x] 64. Implement error tracking
  - [x] 64.1 Configure Sentry integration
    - Set up Sentry SDK
    - Configure DSN and environment from config
    - Enable source code context
    - Set environment tags
    - Only enable in staging and production
    - _Requirements: 20.6_
  
  - [x] 64.2 Implement error reporting
    - Capture all unhandled exceptions
    - Include request context in error reports
    - Group similar errors
    - _Requirements: 20.1, 20.2_
  
  - [x] 64.3 Configure error alerting
    - Set up alerts for error rate thresholds
    - Alert on critical errors immediately
    - _Requirements: 53.6_

- [x] 65. Implement performance monitoring
  - [x] 65.1 Set up telemetry handlers
    - Track Phoenix endpoint metrics
    - Track Ecto query performance
    - Track Oban job performance
    - Track external service call latency
    - _Requirements: 74.1, 74.2, 74.3, 74.4_
  
  - [x] 65.2 Configure performance alerting
    - Alert when p99 response time exceeds 300ms
    - Alert on slow database queries (>1000ms)
    - Alert on high memory or CPU usage
    - _Requirements: 28.7, 74.5_
  
  - [x] 65.3 Create performance dashboards
    - Display response time percentiles (p50, p95, p99)
    - Display database query performance
    - Display memory and CPU usage
    - Display cache hit rates
    - _Requirements: 74.6_
  
  - [x] 65.4 Write unit tests for telemetry
    - Test metric collection
    - Test slow query logging
    - _Requirements: 74.1, 74.2_

- [x] 66. Implement distributed tracing
  - [x] 66.1 Configure OpenTelemetry
    - Set up OpenTelemetry SDK
    - Configure trace exporters
    - Instrument Phoenix, Ecto, HTTP clients
    - _Requirements: 53.5, 74.7_
  
  - [x] 66.2 Implement trace context propagation
    - Propagate trace context across service boundaries
    - Include trace ID in logs
    - _Requirements: 53.5_

- [x] 67. Implement cache monitoring
  - [x] 67.1 Track cache metrics
    - Monitor cache hit rates
    - Monitor cache miss rates
    - Track cache size and memory usage
    - _Requirements: 57.7_
  
  - [x] 67.2 Configure cache alerting
    - Alert on cache hit rate degradation
    - Alert on cache connection failures
    - _Requirements: 57.7_
  
  - [x] 67.3 Write property test for cache invalidation
    - **Property 40: Cache invalidation on update**
    - **Validates: Requirements 57.5**
    - Verify cache entries are invalidated after data updates

- [x] 68. Implement health monitoring
  - Health check endpoint already created in Phase 1
  - Verify health checks cover all critical services
  - Set up uptime monitoring
  - Configure health check alerts
  - _Requirements: 43.1, 43.2, 43.3, 43.4, 43.5_

- [x] 69. Checkpoint - Verify monitoring and observability
  - Test structured logging with request IDs
  - Test error tracking and reporting
  - Test performance metrics collection
  - Test distributed tracing
  - Test cache monitoring
  - Verify alerts are configured
  - Ensure all tests pass


### Phase 10: Testing & Documentation (Week 15)

- [x] 70. Implement comprehensive unit tests
  - [x] 70.1 Write unit tests for Accounts context
    - Test user registration
    - Test authentication
    - Test password reset
    - Test profile updates
    - Test account deletion
    - _Requirements: 50.1, 50.3_
  
  - [x] 70.2 Write unit tests for Companies context
    - Test company creation
    - Test company updates
    - Test manager invitations
    - Test role assignments
    - _Requirements: 50.1, 50.3_
  
  - [x] 70.3 Write unit tests for Events context
    - Test event creation
    - Test event updates
    - Test visibility management
    - Test event queries
    - _Requirements: 50.1, 50.3_
  
  - [x] 70.4 Write unit tests for Authorization
    - Test role checking
    - Test permission checking
    - Test company-scoped authorization
    - _Requirements: 50.1, 50.3_
  
  - [x] 70.5 Write unit tests for GraphQL resolvers
    - Test all queries
    - Test all mutations
    - Test error handling
    - Test authorization middleware
    - _Requirements: 50.1, 50.3_

- [x] 71. Implement property-based tests
  - [x] 71.1 Set up StreamData generators
    - Create generators for valid emails, usernames, passwords
    - Create generators for valid phone numbers
    - Create generators for valid dates
    - Create generators for valid file uploads
    - _Requirements: 50.5_
  
  - [x] 71.2 Write property tests for authentication
    - Property 1: Registration creates account with tokens
    - Property 2: Password hashing uses bcrypt
    - Property 3: Uniqueness constraints are enforced
    - Property 4: Invalid input is rejected
    - Property 5: Valid credentials authenticate successfully
    - Property 6: Invalid credentials are rejected
    - Property 7: 2FA is required when enabled
    - Property 8: Token expiration is enforced
    - Property 9: Tokens use RS256 signing
    - Property 10: Authorization checks are enforced
    - _Requirements: 50.5_
  
  - [x] 71.3 Write property tests for token management
    - Property 11: Token refresh round-trip
    - Property 12: Expired tokens are rejected
    - Property 13: Password reset invalidates sessions
    - Property 14: Session revocation invalidates tokens
    - Property 15: Time-limited tokens expire correctly
    - _Requirements: 50.5_
  
  - [x] 71.4 Write property tests for data validation
    - Property 16: Email format validation
    - Property 17: Phone format validation
    - Property 18: File type validation
    - Property 19: File size validation
    - Property 20: Request body size limit
    - Property 21: MIME type validation
    - Property 22: Date range validation
    - _Requirements: 50.5_
  
  - [x] 71.5 Write property tests for multi-tenancy
    - Property 23: Company creation assigns admin role
    - Property 24: Invitation acceptance creates role assignment
    - Property 25: Username uniqueness on update
    - Property 26: Phone verification state transition
    - Property 27: Venue capacity validation
    - _Requirements: 50.5_
  
  - [x] 71.6 Write property tests for event management
    - Property 28: Draft events are hidden from public
    - Property 29: Published events are discoverable
    - Property 30: Event visibility transitions
    - Property 31: GraphQL query depth limit
    - _Requirements: 50.5_
  
  - [x] 71.7 Write property tests for file storage
    - Property 32: Image processing generates variants
    - Property 33: Image aspect ratio preservation
    - Property 34: Sanitization removes malicious input
    - Property 35: Language code validation
    - _Requirements: 50.5_
  
  - [x] 71.8 Write property tests for audit and compliance
    - Property 36: Audit logs contain required fields
    - Property 37: Audit logs are immutable
    - Property 38: Timestamps are stored in UTC
    - _Requirements: 50.5_
  
  - [x] 71.9 Write property tests for system behavior
    - Property 39: Rate limiting enforces limits
    - Property 40: Cache invalidation on update
    - Property 41: Idempotency key deduplication
    - Property 42: Referential integrity enforcement
    - _Requirements: 50.5_

- [x] 72. Implement integration tests
  - [x] 72.1 Write GraphQL integration tests
    - Test complete authentication flows
    - Test complete event management flows
    - Test complete company management flows
    - Test error handling
    - _Requirements: 50.1_
  
  - [x] 72.2 Write webhook integration tests
    - Test webhook signature verification
    - Test webhook processing
    - Test retry logic
    - _Requirements: 50.1_

- [x] 73. Implement E2E tests
  - [x] 73.1 Set up Playwright for E2E testing
    - Configure Playwright with projects for web and backoffice
    - Set up test environment with webServer for Phoenix, web, and backoffice
    - Add e2e scripts to root package.json and Nx targets
    - _Requirements: 50.7_

  - [x] 73.2 Write E2E tests for critical user flows
    - Test user registration and login (web)
    - Test event browsing and search (web)
    - Test profile management (web)
    - Test admin login and access control (backoffice)
    - Test company creation and management (backoffice)
    - Test event creation and publication (backoffice)
    - Test audit log viewing and filtering (backoffice)
    - _Requirements: 50.7_

- [x] 74. Verify test coverage (partial — API 68.8%, frontend meets targets)
  - [x] 74.1 Generate test coverage reports
    - Run mix coveralls for backend
    - Run jest --coverage for frontend
    - _Requirements: 50.2_
  
  - [x] 74.2 Ensure coverage targets are met (partial: frontend meets line targets; API is 68.8% total)
    - Verify 90%+ coverage for critical paths (auth, authorization, payments)
    - Verify 80%+ coverage for business logic
    - Verify 80%+ overall coverage
    - _Requirements: 50.2_
  
  - [x] 74.3 Add coverage reporting to CI (partial)
    - Upload coverage to Codecov or similar
    - Fail CI if coverage drops below thresholds
    - Partial: GitHub Actions coverage artifacts are wired for API, web, backoffice, mobile-user, and mobile-manager; backend threshold enforcement remains pending until 74.2 reaches the 80% global target.
    - _Requirements: 50.4_

- [x] 75. Create API documentation (partial: public deployment URL pending)
  - [x] 75.1 Generate GraphQL schema documentation
    - Use GraphQL introspection to generate docs
    - Include descriptions for all types, fields, arguments
    - _Requirements: 35.7, 65.1_
  
  - [x] 75.2 Create REST API documentation
    - Document webhook endpoints using OpenAPI/Swagger
    - Include request/response examples
    - _Requirements: 65.2_
  
  - [x] 75.3 Document authentication requirements
    - Explain JWT token flow
    - Document OAuth2 integration
    - Document 2FA setup
    - _Requirements: 65.4_
  
  - [x] 75.4 Document rate limits and error codes
    - List all rate limits by endpoint type
    - Document all error codes and meanings
    - Provide error handling examples
    - _Requirements: 36.6, 65.5, 65.6_
  
  - [x] 75.5 Make documentation accessible (partial)
    - Host documentation at /docs endpoint in development
    - Deploy documentation to public URL
    - Partial: development/test endpoints are live at /docs, /docs/openapi.json, /docs/graphql.json, and /docs/graphql.sdl; public deployment remains pending.
    - _Requirements: 65.7_

- [x] 76. Create developer documentation
  - [x] 76.1 Write setup and installation guide
    - Document prerequisites
    - Document Docker Compose setup
    - Document environment configuration
    - Document database setup and seeding
    - _Requirements: 34.1_
  
  - [x] 76.2 Write architecture documentation
    - Document system architecture
    - Document data models
    - Document authentication flow
    - Document authorization model
    - _Requirements: 34.1, 34.2_
  
  - [x] 76.3 Write deployment documentation
    - Document deployment process
    - Document environment configuration
    - Document database migration strategy
    - Document rollback procedures
    - _Requirements: 34.1_
  
  - [x] 76.4 Write troubleshooting guide
    - Document common issues and solutions
    - Document debugging techniques
    - Document log analysis
    - _Requirements: 34.1_

- [x] 77. Checkpoint - Verify testing and documentation
  - Run all unit tests and verify they pass
  - Run all property tests and verify they pass
  - Run all integration tests and verify they pass
  - Run all E2E tests and verify they pass
  - Verify test coverage meets targets
  - Review API documentation for completeness
  - Review developer documentation for accuracy
  - Ensure all documentation is accessible


### Phase 11: Production Readiness (Week 16)

- [x] 78. Set up production environment
  - [x] 78.1 Configure production infrastructure
    - Set up Kubernetes cluster
    - Configure managed PostgreSQL with read replicas
    - Configure Redis cluster
    - Configure S3 bucket with CDN
    - Configure Meilisearch instance
    - _Requirements: 52.4_
  
  - [x] 78.2 Configure production secrets
    - Set up secrets management service (AWS Secrets Manager, Vault)
    - Store all production secrets securely
    - Configure secret rotation
    - _Requirements: 72.2, 72.3_
  
  - [x] 78.3 Configure production monitoring
    - Set up centralized logging
    - Set up error tracking
    - Set up performance monitoring
    - Set up uptime monitoring
    - Configure alerts
    - _Requirements: 53.4, 53.6_

- [x] 79. Implement database backup and recovery
  - [x] 79.1 Configure automated backups
    - Set up daily automated backups
    - Retain daily backups for 30 days
    - Retain weekly backups for 90 days
    - Store backups in separate geographic location
    - Encrypt backups at rest
    - _Requirements: 54.1, 54.2, 54.3, 54.4, 54.5_
  
  - [x] 79.2 Test backup restoration
    - Perform test restoration monthly
    - Document restoration procedures
    - Verify data integrity after restoration
    - _Requirements: 54.6, 54.7_
  
  - [x] 79.3 Create disaster recovery plan
    - Document disaster recovery procedures
    - Define RTO (4 hours) and RPO (1 hour)
    - Maintain infrastructure-as-code for rapid recreation
    - Test disaster recovery quarterly
    - Create runbooks for common failure scenarios
    - Designate on-call personnel
    - _Requirements: 73.1, 73.2, 73.3, 73.4, 73.5, 73.6, 73.7_

- [x] 80. Implement scalability features
  - [x] 80.1 Verify stateless API design
    - Ensure no in-memory session state
    - Store all session data in Redis
    - Verify API can scale horizontally
    - _Requirements: 55.1, 55.2_
  
  - [x] 80.2 Configure database connection pooling
    - Set appropriate pool size for expected load
    - Configure pool timeout and queue
    - _Requirements: 28.3, 55.3_
  
  - [x] 80.3 Configure auto-scaling
    - Set up horizontal pod autoscaling in Kubernetes
    - Configure scaling based on CPU and memory metrics
    - Set min and max replica counts
    - _Requirements: 55.7_
  
  - [x] 80.4 Verify distributed caching
    - Ensure cache works across multiple API instances
    - Test cache invalidation across instances
    - _Requirements: 55.5, 55.6_

- [x] 81. Perform load testing
  - [x] 81.1 Create load test scenarios
    - Simulate 50,000 concurrent users
    - Test authentication flows under load
    - Test event browsing under load
    - Test search under load
    - _Requirements: 28.2_
  
  - [x] 81.2 Run load tests
    - Use k6, Gatling, or similar tool
    - Gradually increase load to target
    - Monitor system behavior under load
    - _Requirements: 28.2_
  
  - [x] 81.3 Verify performance targets
    - Verify p99 API response time < 300ms
    - Verify search response time < 100ms
    - Verify system handles 50,000 concurrent users
    - Identify and fix bottlenecks
    - _Requirements: 28.1, 28.2, 56.6_

- [x] 82. Perform security audit
  - [x] 82.1 Run automated security scans
    - Scan for dependency vulnerabilities
    - Scan for common security issues (OWASP Top 10)
    - Scan for misconfigurations
    - _Requirements: 70.2, 70.3_
  
  - [x] 82.2 Perform manual security review
    - Review authentication and authorization implementation
    - Review input validation and sanitization
    - Review secrets management
    - Review API security (rate limiting, CORS, headers)
    - _Requirements: 70.2_
  
  - [x] 82.3 Fix identified security issues
    - Prioritize critical and high severity issues
    - Fix within defined SLAs (critical: 48 hours)
    - Document mitigations for accepted risks
    - _Requirements: 70.4, 70.5_

- [x] 83. Implement dependency management
  - [x] 83.1 Configure automated dependency updates
    - Set up Dependabot or Renovate
    - Configure update frequency and grouping
    - _Requirements: 70.6_
  
  - [x] 83.2 Configure vulnerability scanning
    - Run vulnerability scans in CI pipeline
    - Alert on critical vulnerabilities
    - _Requirements: 70.2_
  
  - [x] 83.3 Establish update process
    - Review and test dependency updates
    - Update critical vulnerabilities within 48 hours
    - Document known vulnerabilities and mitigations
    - _Requirements: 70.3, 70.4, 70.5_

- [x] 84. Configure CI/CD for production
  - [x] 84.1 Set up staging deployment
    - Configure automatic deployment to staging on merge to main
    - Run smoke tests after staging deployment
    - _Requirements: 51.5_
  
  - [x] 84.2 Set up production deployment
    - Configure manual approval for production deployment
    - Implement blue-green deployment strategy
    - Run database migrations before deployment
    - _Requirements: 51.6, 51.7_
  
  - [x] 84.3 Configure rollback procedures
    - Document rollback process
    - Test rollback in staging
    - Ensure quick rollback capability (<15 minutes)
    - _Requirements: 51.6_

- [x] 85. Implement graceful degradation
  - [x] 85.1 Handle Redis unavailability
    - Continue operating without caching
    - Fall back to direct database queries
    - Log degraded service warnings
    - _Requirements: 68.1_
  
  - [x] 85.2 Handle search service unavailability
    - Fall back to database queries with LIKE/ILIKE
    - Log degraded service warnings
    - _Requirements: 68.2_
  
  - [x] 85.3 Handle email service unavailability
    - Queue emails for later delivery
    - Retry with exponential backoff
    - Log degraded service warnings
    - _Requirements: 68.3_
  
  - [x] 85.4 Handle file storage unavailability
    - Return appropriate errors to users
    - Log incidents for investigation
    - _Requirements: 68.4_
  
  - [x] 85.5 Configure service health monitoring
    - Monitor external service health
    - Alert operations team on degradation
    - _Requirements: 68.5, 68.6, 68.7_
  
  - [x] 85.6 Write unit tests for graceful degradation
    - Test Redis unavailability handling
    - Test search service unavailability handling
    - Test email service unavailability handling
    - _Requirements: 68.1, 68.2, 68.3_

- [x] 86. Implement idempotency for critical operations
  - [x] 86.1 Create idempotency key storage
    - Store idempotency keys in Redis with 24-hour TTL
    - Store response for duplicate requests
    - _Requirements: 67.4, 67.6_
  
  - [x] 86.2 Implement idempotency middleware
    - Check for idempotency key in request headers
    - Return cached response for duplicate keys
    - Store response for new keys
    - _Requirements: 67.1, 67.2, 67.3_
  
  - [x] 86.3 Apply idempotency to critical operations
    - Apply to payment operations (future)
    - Apply to ticket purchases (future)
    - Apply to account creation
    - _Requirements: 67.5_
  
  - [x] 86.4 Write property test for idempotency
    - **Property 41: Idempotency key deduplication**
    - **Validates: Requirements 67.2, 67.3**
    - Test duplicate requests return cached response
  
  - [x] 86.5 Write unit tests for idempotency
    - Test idempotency key storage
    - Test duplicate request handling
    - Test key expiration
    - _Requirements: 67.1, 67.2, 67.3, 67.4_

- [x] 87. Implement timezone handling
  - [x] 87.1 Verify UTC storage
    - Ensure all timestamps stored in UTC
    - Verify database timezone configuration
    - _Requirements: 63.1_
  
  - [x] 87.2 Implement timezone conversion
    - Store event times with timezone information
    - Return timestamps in ISO 8601 format with timezone
    - Support timezone conversion in queries
    - _Requirements: 63.2, 63.3, 63.4, 63.6_
  
  - [x] 87.3 Implement frontend timezone handling
    - Display times in user's local timezone
    - Show timezone in event details
    - _Requirements: 63.5_
  
  - [x] 87.4 Write property test for UTC storage
    - **Property 38: Timestamps are stored in UTC**
    - **Validates: Requirements 63.1**
    - Verify all timestamps are in UTC
  
  - [x] 87.5 Write unit tests for timezone handling
    - Test UTC storage
    - Test timezone conversion
    - Test ISO 8601 formatting
    - _Requirements: 63.1, 63.2, 63.3, 63.4_

- [x] 88. Create database seeding for production
  - [x] 88.1 Create production seed data
    - Create SUPERADMIN account
    - Create initial system configuration
    - Do not create test data in production
    - _Requirements: 33.7_
  
  - [x] 88.2 Document seeding process
    - Document how to run seeds
    - Document seed data contents
    - _Requirements: 33.1, 33.6_

- [x] 89. Perform final production deployment
  - [x] 89.1 Deploy to production
    - Run database migrations
    - Deploy API instances
    - Deploy frontend applications
    - Verify health checks
    - _Requirements: 51.6, 51.7_
  
  - [x] 89.2 Verify production deployment
    - Test authentication flows
    - Test event browsing
    - Test search functionality
    - Test all critical user flows
    - Monitor for errors
    - _Requirements: 51.6_
  
  - [x] 89.3 Monitor post-deployment
    - Monitor metrics for 24 hours
    - Monitor error rates
    - Monitor performance
    - Be ready to rollback if issues arise
    - _Requirements: 51.6_

- [x] 90. Final checkpoint - Production readiness verification
  - Verify all infrastructure is configured
  - Verify backups are running
  - Verify monitoring and alerting is active
  - Verify load testing passed
  - Verify security audit passed
  - Verify production deployment succeeded
  - Verify all critical flows work in production
  - Document any known issues or limitations

## Notes

- Tasks marked with `*` are optional property-based and unit tests that can be skipped for faster MVP delivery
- Each task references specific requirements for traceability
- Checkpoints ensure incremental validation at the end of each phase
- Property tests validate universal correctness properties across the input space
- Unit tests validate specific examples, edge cases, and integration points
- The implementation follows a bottom-up approach: infrastructure → backend → frontend → production

## Success Criteria

The Core Platform Foundation is complete when:

1. All 11 foundation phases are implemented and tested
2. Test coverage exceeds 80% overall, 90% for critical paths
3. All property tests pass with 100+ iterations
4. System handles 50,000 concurrent users with p99 < 300ms
5. Search responds within 100ms
6. All security measures are in place and audited
7. Production deployment is successful and stable
8. Documentation is complete and accurate
9. Monitoring and alerting are operational
10. Disaster recovery plan is tested and documented

The full ZENY TFG demo is complete when Phases 12–17 are also finished.


---

### Phase 12: Technical Debt & Hardening (Week 17)

- [x] 87. Close API test coverage gap
  - [x] 87.1 Add tests for Events context edge cases
    - Test concurrent event publication
    - Test event with invalid venue_id
    - Test event category/tag filtering edge cases
    - _Requirements: 50.2_
  
  - [x] 87.2 Add tests for Search integration
    - Test Meilisearch indexing failures
    - Test search with special characters
    - Test search fallback to DB when Meilisearch is down
    - _Requirements: 50.2, 56.7_
  
  - [x] 87.3 Add tests for Webhook processing
    - Test each provider's signature verification
    - Test webhook replay attack prevention
    - Test webhook processing timeout handling
    - _Requirements: 50.2, 19.2_
  
  - [x] 87.4 Add tests for Graceful degradation paths
    - Test Redis failure → direct DB queries
    - Test email service failure → queue retry
    - Test storage failure → user error response
    - _Requirements: 50.2, 68.1, 68.2, 68.3_
  
  - [x] 87.5 Verify coverage reaches 80% target
    - Run `bash run_in_api.sh mix coveralls.json`
    - Confirm overall ≥ 80%, critical paths ≥ 90%
    - _Requirements: 50.2_

- [x] 88. Implement GraphQL depth and complexity limits
  - [x] 88.1 Add Absinthe complexity middleware
    - Configure max query complexity (e.g., 200 points)
    - Assign costs to fields (connections = 10, scalars = 1)
    - Return structured error when exceeded
    - _Requirements: 16.2, 16.3, 16.4_
  
  - [x] 88.2 Add max depth check
    - Limit query depth to 10 levels
    - Return structured error when exceeded
    - _Requirements: 16.2_
  
  - [x] 88.3 Write tests for GraphQL limits
    - Test deeply nested query is rejected
    - Test high-complexity query is rejected
    - Test normal queries pass
    - _Requirements: 16.2, 16.3, 16.4_

- [x] 89. Fix ForceSSL test failures
  - [x] 89.1 Conditionally disable ForceSSL in test config
    - Add `config :zeny, ZenyWeb.Endpoint, force_ssl: false` to test.exs
    - Or adjust test helpers to use HTTPS scheme
    - Verify all 38 previously failing tests pass
    - _Requirements: 25.1_

- [x] 90. Add missing GraphQL resolvers for mobile apps
  - [x] 90.1 Implement myCompanyEvents resolver
    - Query events filtered by user's company roles
    - Support pagination and visibility filters
    - _Requirements: 35.2_
  
  - [x] 90.2 Implement myCompany resolver
    - Return first company from user's company roles
    - Include company details and manager list
    - _Requirements: 35.2_
  
  - [x] 90.3 Update @zeny/api-client codegen
    - Run codegen to pick up new resolvers
    - Verify mobile-manager queries work
    - _Requirements: 31.5_

- [x] 91. Checkpoint — Technical debt resolved
  - API coverage ≥ 80%
  - GraphQL limits enforced
  - ForceSSL tests green
  - Mobile resolvers functional


### Phase 13: Internationalization & Translations (Week 18)

- [x] 92. Implement backend i18n
  - [x] 92.1 Configure Gettext for API
    - Set up Gettext with ES and EN locales
    - Create PO files for error messages, emails, notifications
    - Extract all hardcoded strings to Gettext calls
    - _Requirements: 29.1, 29.3, 29.5_
  
  - [x] 92.2 Add locale detection and preference
    - Read Accept-Language header for default locale
    - Use user's stored language preference when authenticated
    - Pass locale through GraphQL context
    - _Requirements: 29.2, 29.6, 29.7_
  
  - [x] 92.3 Translate email templates
    - Create ES and EN versions of all email templates
    - Use user's language preference for email locale
    - _Requirements: 29.3_

- [x] 93. Implement frontend i18n (web)
  - [x] 93.1 Set up next-intl or react-i18next in apps/web
    - Configure ES and EN locales
    - Set up locale detection from browser
    - Add language switcher component
    - _Requirements: 29.1, 29.6_
  
  - [x] 93.2 Extract all strings to translation files
    - Create JSON translation files for ES and EN
    - Replace all hardcoded strings with translation keys
    - Include form labels, buttons, errors, page titles
    - _Requirements: 29.5_
  
  - [x] 93.3 Translate backoffice app
    - Same setup as web (next-intl or react-i18next)
    - ES and EN translation files
    - _Requirements: 29.1_

- [x] 94. Implement mobile i18n
  - [x] 94.1 Set up expo-localization + i18next in mobile apps
    - Configure ES and EN locales
    - Detect device language as default
    - Sync with user preference from API
    - _Requirements: 29.1, 29.6_
  
  - [x] 94.2 Extract all strings in mobile-user
    - Create translation JSON files
    - Replace hardcoded strings
    - _Requirements: 29.5_
  
  - [x] 94.3 Extract all strings in mobile-manager
    - Create translation JSON files
    - Replace hardcoded strings
    - _Requirements: 29.5_

- [x] 95. Checkpoint — i18n complete
  - All apps display in ES and EN
  - Language switcher works
  - Emails sent in user's preferred language
  - API errors returned in user's locale


### Phase 14: Deployment & Infrastructure (Week 19)

- [x] 96. Local deployment setup
  - [x] 96.1 Create unified local startup script
    - Single command to start all services (Docker Compose + apps)
    - Document prerequisites (Docker, Node, pnpm, WSL for API)
    - Create `scripts/start-local.sh` and `scripts/start-local.ps1`
    - _Requirements: 32.1, 32.3_
  
  - [x] 96.2 Create production-like local build
    - Dockerfile for API (multi-stage Elixir release)
    - Dockerfile for web (Next.js standalone)
    - Dockerfile for backoffice (Next.js standalone)
    - docker-compose.local-prod.yml that runs everything containerized
    - _Requirements: 32.1_
  
  - [x] 96.3 Create database seed for demo
    - Seed with realistic demo data (events, companies, users)
    - Include sample images and logos
    - Make it visually impressive for TFG presentation
    - _Requirements: 33.1, 33.2, 33.3, 33.4, 33.5_

- [x] 97. NAS deployment setup
  - [x] 97.1 Create NAS-optimized Docker Compose
    - docker-compose.nas.yml with resource limits for NAS hardware
    - Traefik or Caddy as reverse proxy with auto-SSL (Let's Encrypt)
    - Configure for single-node deployment (no K8s)
    - Persistent volumes for PostgreSQL, Redis, Meilisearch, uploads
    - _Requirements: 52.4_
  
  - [x] 97.2 Create NAS deployment scripts
    - `scripts/deploy-nas.sh` — build images, push to NAS, restart services
    - Configure environment variables for NAS domain
    - Set up automatic backups to NAS storage
    - _Requirements: 51.5_
  
  - [x] 97.3 Document NAS deployment
    - Hardware requirements
    - Network configuration (port forwarding, DNS)
    - SSL certificate setup
    - Backup and restore procedures
    - _Requirements: 34.1_

- [x] 98. AWS deployment (optional, documented)
  - [x] 98.1 Verify Terraform modules
    - Review existing Terraform for correctness
    - Fix cross-references between modules (EKS OIDC, RDS ARN)
    - Document estimated monthly cost
    - _Requirements: 52.4_
  
  - [x] 98.2 Create lightweight AWS alternative
    - Single EC2 instance deployment option (t3.medium)
    - docker-compose on EC2 with RDS and ElastiCache
    - Cheaper than full EKS for TFG demo
    - _Requirements: 52.4_
  
  - [x] 98.3 Document AWS deployment options
    - Full EKS (production-grade, expensive)
    - Single EC2 (demo-grade, affordable)
    - Cost comparison table
    - _Requirements: 34.1_

- [x] 99. Checkpoint — Deployment options ready
  - Local dev environment starts with one command
  - NAS deployment tested and documented
  - AWS options documented with cost estimates


### Phase 15: Complete Frontend Applications (Weeks 20-22)

- [x] 100. Web platform UX polish
  - [x] 100.1 Redesign landing page
    - Hero section with event highlights
    - Featured events carousel
    - Category browsing
    - Search bar prominent
    - Responsive design (mobile-first)
    - ZENY brand colors and typography
    - _Requirements: 30.2, 30.3_
  
  - [x] 100.2 Polish event detail page
    - Event hero image/banner
    - Date, venue, price information
    - Ticket type selection (when ticket system ready)
    - Share buttons
    - Related events
    - _Requirements: 15.7_
  
  - [x] 100.3 Polish user dashboard
    - My tickets section (placeholder until ticket system)
    - My events (for managers)
    - Quick actions
    - Notification center
    - _Requirements: 8.6_
  
  - [x] 100.4 Add dark/light theme toggle
    - Implement theme context with localStorage persistence
    - Apply ZENY brand colors per theme
    - Sync with user preference in API
    - _Requirements: 30.1, 30.2, 30.3, 30.4, 30.5_
  
  - [x] 100.5 Add loading states and error boundaries
    - Skeleton loaders for all pages
    - Error boundary with retry
    - Toast notifications for actions
    - _Requirements: 20.1_

- [x] 101. Consumer mobile app completion
  - [x] 101.1 Implement OAuth login (Google + Apple)
    - Set up expo-auth-session
    - Wire Google and Apple Sign-In buttons
    - Handle token exchange with backend
    - _Requirements: 1.8, 2.4_
  
  - [x] 101.2 Build marketplace screen
    - Event discovery with categories
    - Horizontal scrollable sections (trending, nearby, upcoming)
    - Pull-to-refresh and infinite scroll
    - _Requirements: 15.1, 15.3_
  
  - [x] 101.3 Build artist/organizer profile screen
    - Company/organizer public profile
    - List of their events
    - Follow button (placeholder)
    - _Requirements: 15.7_
  
  - [x] 101.4 Add loading skeletons and animations
    - Replace ActivityIndicator with skeleton placeholders
    - Add page transition animations
    - Haptic feedback on actions
    - _Requirements: 28.1_
  
  - [x] 101.5 Implement infinite scroll pagination
    - Convert offset pagination to cursor-based
    - Add onEndReached loading for event lists
    - _Requirements: 15.5_
  
  - [x] 101.6 Polish navigation and tab bar
    - Custom tab bar with ZENY branding
    - Smooth transitions between screens
    - Deep linking support
    - _Requirements: 45.1_

- [x] 102. Manager mobile app completion
  - [x] 102.1 Add venue picker to event creation
    - Searchable dropdown for venues
    - Option to create new venue inline
    - _Requirements: 14.6_
  
  - [x] 102.2 Add event statistics screen
    - Ticket sales summary (placeholder data)
    - Scan count (placeholder)
    - Revenue chart (placeholder)
    - _Requirements: 12.1_
  
  - [x] 102.3 Polish manager dashboard
    - Quick stats cards (events, scans, revenue)
    - Recent activity feed
    - Upcoming events timeline
    - _Requirements: 10.3_

- [x] 103. Backoffice improvements
  - [x] 103.1 Add data visualization
    - User growth chart
    - Event creation trends
    - System metrics graphs
    - _Requirements: 47.6_
  
  - [x] 103.2 Add bulk actions
    - Bulk user role assignment
    - Bulk event visibility changes
    - Export data to CSV
    - _Requirements: 47.3, 47.4_

- [x] 104. Checkpoint — Frontend apps demo-ready
  - Web platform looks professional and polished
  - Mobile apps are smooth and complete
  - Backoffice has useful dashboards
  - All apps support ES/EN


### Phase 16: Ticket System & Scanner (Weeks 23-25)

- [x] 105. Implement ticket types and pricing
  - [x] 105.1 Create ticket_types table and schema
    - Fields: id, event_id, name, description, price, currency, quantity, sold_count, sale_start, sale_end
    - Constraints: price ≥ 0, quantity > 0, sale_start < sale_end
    - _Requirements: 12.1_
  
  - [x] 105.2 Create tickets table and schema
    - Fields: id, ticket_type_id, user_id, order_id, status, qr_code_hash, validated_at, validated_by
    - Status enum: pending, active, used, cancelled, refunded
    - _Requirements: 12.1_
  
  - [x] 105.3 Create orders table and schema
    - Fields: id, user_id, event_id, total_amount, currency, status, payment_provider, payment_id
    - Status enum: pending, paid, failed, refunded
    - _Requirements: 12.1_
  
  - [x] 105.4 Implement ticket type CRUD
    - Create/update/delete ticket types for an event
    - Validate availability windows
    - _Requirements: 12.1_
  
  - [x] 105.5 Add GraphQL schema for tickets
    - TicketType, Ticket, Order types
    - Mutations: createTicketType, updateTicketType, purchaseTickets
    - Queries: myTickets, ticket, eventTicketTypes
    - _Requirements: 35.2_

- [x] 106. Implement ticket purchase flow
  - [x] 106.1 Create purchase order function
    - Validate ticket availability (atomic decrement)
    - Create order with pending status
    - Reserve tickets for 15 minutes
    - _Requirements: 12.1_
  
  - [x] 106.2 Integrate Stripe for payments
    - Create Stripe PaymentIntent
    - Handle payment confirmation webhook
    - Update order status on success/failure
    - _Requirements: 19.7_
  
  - [x] 106.3 Generate ticket QR codes
    - Generate unique ticket identifier
    - Create TOTP-based rotating QR code data
    - Store hash for offline validation
    - _Requirements: 12.1_
  
  - [x] 106.4 Send ticket confirmation email
    - Email with ticket details and QR code
    - PDF attachment option
    - _Requirements: 41.3_
  
  - [x] 106.5 Build purchase UI in web and mobile
    - Ticket type selection
    - Quantity picker
    - Stripe payment form (Elements)
    - Order confirmation screen
    - _Requirements: 45.1, 46.1_
    - **Implementation:**
      - mobile-user: `app/event/[id]/purchase.tsx` (ticket selection,
        Stripe Payment Sheet) + `app/purchase/[orderId]/confirmation.tsx`
        (status polling).
      - web: `app/(public)/events/[id]/purchase` (ticket selection +
        Stripe Elements via PaymentElement) + `app/(public)/purchase/[orderId]/confirmation`
        (status polling).
      - Backend: `purchaseTickets` returns Stripe `client_secret`;
        ProcessWebhookWorker confirms / fails orders idempotently.

- [x] 107. Implement scanner mode (packages/totp + backend + mobile UI)
  - [x] 107.1 Implement TOTP ticket crypto
    - Generate TOTP secrets per ticket
    - Create rotating QR code values (30-second window)
    - Implement hash verification function
    - _Requirements: (scanner spec)_
  
  - [x] 107.2 Implement offline hash cache
    - Download event ticket hashes to device
    - Encrypt cache with AES-256-GCM in SecureStore
    - Validate tickets against local cache when offline
    - _Requirements: (scanner spec)_
  
  - [x] 107.3 Implement scan sync pipeline
    - Queue scans locally when offline
    - Sync to server when connection restored
    - Conflict resolution: first-timestamp-wins
    - _Requirements: (scanner spec)_
  
  - [x] 107.4 Build scanner UI in mobile-manager
    - Camera-based QR scanner (expo-camera with the system code scanner;
      drop-in upgrade path to react-native-vision-camera in low-light venues)
    - Scan result overlay (valid/already used/invalid/not in cache)
    - Offline indicator and pending-sync badge
    - Scan history persisted in expo-sqlite
    - _Requirements: 45.1_
    - **Implementation:** `apps/mobile-manager/app/(scanner)/{activate,scan}.tsx`
      with the `lib/scanner/{api,cache,channel,local-log,master-key,store}.ts`
      stack. AES-256-GCM cache decryption mirrors `Zeny.Tickets.CacheCrypto`
      via `@noble/ciphers` + HKDF-SHA256.

- [x] 108. Implement real-time ticket revocation
  - [x] 108.1 Set up Phoenix Channels for scanner
    - Create scanner channel with event-scoped topics
    - Push revocation events to connected scanners
    - Target < 1 second propagation
    - _Requirements: (scanner spec)_
  
  - [x] 108.2 Handle revocation in scanner app
    - Listen for revocation events
    - Update local cache immediately
    - Show visual indicator for revoked tickets
    - _Requirements: (scanner spec)_
    - **Implementation:** `lib/scanner/channel.ts` subscribes via
      `phoenix-js` to `scanner:EVENT_ID` and dispatches
      `ticket:invalidated`, `ticket:added`, and `token:revoked` to the
      zustand store. On `token:revoked` the scanner auto-deactivates,
      clears the encrypted cache plus used-log, and routes back to
      `/activate`.

- [x] 109. Checkpoint — Ticket system functional
  - Tickets can be purchased (Stripe test mode + Payment Sheet on mobile,
    Stripe Elements on web).
  - QR codes generated and stored on each ticket; rotating TOTP supported
    by `@zeny/totp` and verified by the server's nimble_totp pipeline.
  - Scanner validates tickets online and offline (encrypted hash cache).
  - Revocation propagates in real-time via Phoenix Channel.
  - **Backend:** 70+ tests cover Tickets context, CacheCrypto AES-256-GCM,
    Scanner REST controller, ScannerChannel broadcasts, and Stripe webhook
    → confirm_payment / fail_order. Migrations clean. Credo --strict clean
    on Phase 16 sources.
  - **Frontend:** purchase flows (web + mobile-user) and scanner mode
    (mobile-manager) wired end-to-end. Local Stripe test mode supported via
    deterministic fake intent so tests don't require network access.


### Phase 17: Demo Polish & TFG Presentation (Week 26)

- [x] 110. Create demo environment
  - [x] 110.1 Seed impressive demo data
    - 3-5 companies with logos and branding
    - 15-20 events with real-looking images (Unsplash)
    - Multiple ticket types per event
    - Sample users with purchase history (orders + tickets)
    - Scanner tokens for demo events
  
  - [x] 110.2 Extend demo seed with ticket types, orders, and scanner tokens
    - Add 2-3 ticket types per published event (General, VIP, Early Bird)
    - Create 3-5 completed orders with paid tickets (for QR scanning demo)
    - Create 1-2 activated scanner tokens for the main demo event
    - Generate QR code PNG files in `docs/demo-qr-codes/` for live scanning
    - _See: PROBLEMS.md P5_
  
  - [x] 110.3 Create demo walkthrough script
    - Document step-by-step demo flow in `docs/DEMO_SCRIPT.md`
    - Cover: registration → browse → purchase → scan → manage
    - Include admin/backoffice demo
    - Include fallback plan if something fails
    - _Requirements: 34.1_
  
  - [x] 110.4 Create demo-reset script
    - Create `scripts/demo-reset.ps1` that: stops services, drops volumes, restarts Docker, migrates, seeds
    - Single command to get a clean demo environment
    - _See: PROBLEMS.md P4_
  
  - [x] 110.5 Create demo GraphQL queries document
    - Create `docs/demo-queries.md` with copy-paste queries for GraphiQL
    - Include: auth flow, event listing, purchase, admin queries, scanner verify
    - _See: PROBLEMS.md P8_

- [x] 111. Final QoL improvements
  - [x] 111.1 Fix backoffice dashboard hardcoded stats (CRITICAL for demo)
    - Create `platformStats` GraphQL query in admin_queries.ex (requires SUPERADMIN/SUPPORT)
    - Resolver counts users, events, companies, tickets from DB
    - Add PLATFORM_STATS_QUERY to `@zeny/api-client`
    - Replace hardcoded values in `apps/backoffice/app/(admin)/dashboard/page.tsx`
    - Replace `Math.random()` charts with static coherent data or real query
    - _See: PROBLEMS.md P1, P18_
  
  - [x] 111.2 Configure Stripe test keys
    - Add `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` to `.env` and `.env.example`
    - Verify `Zeny.Payments.Stripe` reads from env correctly
    - Optionally: add mock mode for demo without real Stripe account
    - _See: PROBLEMS.md P2_
  
  - [x] 111.3 Fix WSL2 port forwarding in startup script
    - Add automatic WSL IP detection and `netsh portproxy` to `scripts/start-local.ps1`
    - Requires running as Administrator — add check and warning
    - _See: PROBLEMS.md P3_
  
  - [x] 111.4 Enable purchase button in mobile-user
    - Remove `disabled={true}` from "Comprar entradas" button in `apps/mobile-user/app/event/[id]/index.tsx`
    - Condition on `ticketTypes.length > 0` instead
    - _See: PROBLEMS.md P6_
  
  - [x] 111.5 Add venue picker to manager create event form
    - Replace raw UUID TextInput with a dropdown/picker in `apps/mobile-manager/app/event/create.tsx`
    - Query venues for the user's company and display as selectable list
    - _See: PROBLEMS.md P7_
  
  - [x] 111.6 Update ROADMAP.md phase statuses
    - Mark Phase 12, 14, 15, 16 as "completed" (currently shown as "pending")
    - _See: PROBLEMS.md P17_
  
  - [x] 111.7 Verify Meilisearch indexing after demo seed
    - Ensure `Events.publish_event` triggers search indexing via Oban worker
    - Add verification step to demo-reset script (curl Meilisearch stats)
    - If empty, create `mix search.reindex` task
    - _See: PROBLEMS.md P10_

  - [x] 111.8 Add push notification stubs
    - Configure expo-notifications
    - Send push on ticket purchase confirmation
    - Send push on event reminder (1 day before)
    - _Requirements: 62.1_
  
  - [x] 111.9 Add social sharing
    - Share event links from mobile and web
    - Open Graph meta tags for event pages
    - _Requirements: 15.7_
  
  - [x] 111.10 Add onboarding flow
    - First-time user tutorial (3-4 screens)
    - Explain key features
    - _Requirements: 45.1_

  - [x] 111.11 Manager: Scanner Token management UI
    - Screen in mobile-manager to create/list/revoke scanner tokens
    - Uses CREATE_SCANNER_TOKEN_MUTATION, SCANNER_TOKENS_QUERY,
      REVOKE_SCANNER_TOKEN_MUTATION from @zeny/api-client
    - Show raw token only once on creation (copy-to-clipboard)
    - _Requirements: (scanner spec §1)_

  - [x] 111.12 Stripe end-to-end validation
    - Run `stripe listen` against a deployed staging environment
    - Verify real webhook signatures (not just test-mode fakes)
    - Document results in docs/STRIPE_SETUP.md
    - _Requirements: 19.7_

  - [x] 111.13 Upgrade scanner camera to react-native-vision-camera
    - Replace expo-camera with react-native-vision-camera for low-light
    - Requires EAS dev client build (not Expo Go)
    - Add auto-torch toggle based on ambient light sensor
    - _Requirements: (scanner spec §9)_

  - [x] 111.14 Order expiration cron
    - Oban cron job that marks pending orders as "expired" after 15 minutes
    - Releases reserved stock (calls Tickets.fail_order)
    - _Requirements: 12.1_

  - [x] 111.15 Frontend lint + typecheck pass
    - Run `pnpm install` after new deps (@noble/ciphers, @stripe/*, phoenix, etc.)
    - Fix any TS errors in new purchase/scanner screens
    - Ensure `pnpm exec nx affected --target=lint` and `--target=typecheck` pass
    - _Requirements: 51.1_

- [x] 112. Performance and final testing
  - [x] 112.1 Run load tests against NAS/local deployment
    - Verify acceptable response times on target hardware
    - Document performance characteristics
    - _Requirements: 28.1, 28.2_
  
  - [x] 112.2 Run full E2E suite
    - Verify all critical flows work end-to-end
    - Fix any regressions
    - _Requirements: 50.7_
  
  - [x] 112.3 Security final check
    - Run mix_audit and sobelow
    - Verify no secrets in repo
    - Check OWASP Top 10 compliance
    - _Requirements: 70.2, 70.3_

- [x] 113. Documentation for TFG
  - [x] 113.1 Create architecture diagrams
    - System context diagram
    - Container diagram
    - Component diagram (C4 model)
    - Deployment diagram (local/NAS/AWS)
    - _Requirements: 34.1_
  
  - [x] 113.2 Write technical report sections
    - Technology justification
    - Architecture decisions (ADRs)
    - Security model explanation
    - Performance analysis
    - _Requirements: 34.1_
  
  - [x] 113.3 Create presentation materials
    - Slides with screenshots
    - Live demo preparation
    - Backup video recording of demo
    - _Requirements: 34.1_

- [x] 114. Final checkpoint — TFG demo ready
  - All apps functional and polished
  - Demo data looks professional
  - Deployment works on target environment (local or NAS)
  - Documentation complete for academic submission
  - Presentation materials ready


### Phase 18: TFG Academic Documentation (Week 27-28)

- [x] 115. Write TFG.md (Memoria del Proyecto)
  - [x] 115.1 Write introduction and motivation
    - Project context: SaaS ticketing for live events
    - Problem statement: fraud, offline validation, UX
    - Personal motivation and academic justification
    - _Requirements: 90.4_
  
  - [x] 115.2 Write market analysis and state of the art
    - Competitive analysis: DICE FM, Fever, Ticketmaster, Fourvenues, Entradium
    - Feature comparison table
    - Differentiation: TOTP tickets, offline scanner, anti-scalping
    - _Requirements: 90.4_
  
  - [x] 115.3 Write objectives section
    - General objectives (3-4)
    - Specific objectives (6-8)
    - Map objectives to implemented features
    - _Requirements: 90.4_
  
  - [x] 115.4 Write methodology section
    - Agile methodology (spec-driven development)
    - Phase-based approach (11+6 phases)
    - Tools: Nx, GitHub Actions, Kiro, property-based testing
    - _Requirements: 90.4_
  
  - [x] 115.5 Write architecture and design section
    - System context diagram (C4 Level 1)
    - Container diagram (C4 Level 2)
    - Component diagram (C4 Level 3) for API
    - Deployment diagram (local/NAS/AWS)
    - Technology justification (Elixir, Phoenix, Next.js, Expo, PostgreSQL)
    - _Requirements: 90.3, 90.4_
  
  - [x] 115.6 Write database design section
    - ER diagram (Mermaid)
    - Table descriptions and relationships
    - Migration strategy
    - _Requirements: 90.4_
  
  - [x] 115.7 Write TOTP ticket system section
    - TOTP algorithm explanation
    - QR payload format
    - Offline validation flow
    - Sync and conflict resolution
    - Reference SCANNER_BEHAVIOUR.md
    - _Requirements: 90.4_
  
  - [x] 115.8 Write security section
    - Auth model (JWT RS256, refresh tokens, 2FA)
    - RBAC model
    - Input validation and sanitization
    - Rate limiting and anti-scraping
    - OWASP Top 10 compliance checklist
    - _Requirements: 90.4_
  
  - [x] 115.9 Write implementation and challenges section
    - Key technical decisions and ADRs
    - Windows/WSL development challenges
    - Performance optimizations
    - Testing strategy (unit, property, integration, E2E)
    - _Requirements: 90.4_
  
  - [x] 115.10 Write results and conclusions
    - Performance metrics (p99, coverage, test counts)
    - Degree of objective achievement
    - Limitations
    - Future work (Phase 20 features)
    - Personal conclusions
    - _Requirements: 90.4, 90.7_
  
  - [x] 115.11 Write bibliography
    - Academic references (APA format)
    - Technical documentation references
    - Web references
    - _Requirements: 90.4_

- [x] 116. Write Manual_Tecnico.md
  - [x] 116.1 Write system requirements and prerequisites
    - Hardware requirements (local, NAS, AWS)
    - Software requirements (Docker, Node, pnpm, Elixir/WSL)
    - Network requirements
    - _Requirements: 90.4_
  
  - [x] 116.2 Write installation guide
    - Local development setup (step by step)
    - NAS deployment (step by step)
    - AWS deployment (overview + reference to infra docs)
    - Environment variables reference
    - _Requirements: 79.1, 80.1, 81.2_
  
  - [x] 116.3 Write system administration guide
    - Database backup and restore
    - Log access and monitoring
    - User management (SUPERADMIN operations)
    - Troubleshooting common issues
    - _Requirements: 90.4_
  
  - [x] 116.4 Write API reference summary
    - GraphQL schema overview
    - Authentication flow
    - Key mutations and queries
    - Webhook endpoints
    - Rate limits table
    - _Requirements: 90.4_

- [x] 117. Write Manual_Usuario.md
  - [x] 117.1 Write consumer user guide
    - Registration and login
    - Browsing and searching events
    - Purchasing tickets
    - Viewing and managing tickets
    - Profile management
    - _Requirements: 90.2_
  
  - [x] 117.2 Write manager user guide
    - Company setup
    - Creating and managing events
    - Publishing events
    - Scanner mode usage
    - Inviting managers
    - _Requirements: 90.2_
  
  - [x] 117.3 Write admin/backoffice guide
    - Login and access
    - User management
    - Company oversight
    - Audit log viewing
    - System health monitoring
    - _Requirements: 90.2_
  
  - [x] 117.4 Add screenshots and visual guides
    - Capture key screens from web, mobile, backoffice
    - Annotate with numbered steps
    - Include both ES and EN versions
    - _Requirements: 90.2_

- [x] 118. Generate web-accessible documentation
  - [x] 118.1 Set up docs site (in apps/web or standalone)
    - Create /docs route or subdomain
    - Render Manual_Tecnico and Manual_Usuario as HTML
    - Include API docs (GraphQL SDL, OpenAPI)
    - _Requirements: 90.4_
  
  - [x] 118.2 Generate PDF versions
    - Export TFG.md as PDF (with proper formatting, TOC, page numbers)
    - Export Manual_Tecnico.md as PDF
    - Export Manual_Usuario.md as PDF
    - _Requirements: 90.4_

- [x] 119. Write sustainability and employability sections
  - [x] 119.1 Write sustainability plan
    - Energy analysis of infrastructure (NAS vs cloud)
    - Virtualization and containerization benefits
    - Hardware reuse (NAS deployment)
    - _Requirements: 90.4_
  
  - [x] 119.2 Write employability section
    - Technical CV update
    - LinkedIn profile update with project
    - Skills and competencies acquired
    - _Requirements: 90.4_
  
  - [x] 119.3 Write English executive summary
    - 300-word project summary in English
    - Technical glossary (ES/EN)
    - English labels in all diagrams
    - _Requirements: 90.4_

- [x] 120. Prepare presentation materials
  - [x] 120.1 Create slide deck (Marp or PowerPoint)
    - 15-20 slides for 20-minute presentation
    - Cover: intro, objectives, architecture, demo, conclusions
    - Include CES Lope de Vega branding
    - _Requirements: 90.5_
  
  - [x] 120.2 Record backup demo video
    - Full walkthrough: register → browse → buy → scan → admin
    - 5-10 minutes maximum
    - Include both web and mobile
    - _Requirements: 90.5_
  
  - [x] 120.3 Prepare live demo script
    - Step-by-step demo flow with timing
    - Fallback plan if something fails
    - Pre-seeded data ready
    - _Requirements: 90.2_

- [x] 121. Checkpoint — Academic documentation complete
  - TFG.md covers all required sections from bases
  - Manual_Tecnico.md is complete and accurate
  - Manual_Usuario.md has screenshots and clear instructions
  - PDFs generated and formatted correctly
  - Presentation ready for 20-minute defense
  - All criteria from "Criterios Proyecto Transversal Integrador" addressed


### Phase 19: Future Features — Out of TFG Scope (If Time Permits)

- [ ] 122. Fan-to-Fan ticket marketplace
  - [ ] 122.1 Design marketplace schema
    - Create listings table (ticket_id, seller_id, price, status)
    - Create marketplace_transactions table
    - Anti-scalping: price cap at original + 10%
    - _Requirements: (future)_
  
  - [ ] 122.2 Implement listing and purchase flow
    - Seller lists ticket → buyer claims → payment → transfer
    - Gift/claim flow with expiration
    - Limit: 2 resales per ticket lifetime
    - _Requirements: (future)_
  
  - [ ] 122.3 Build marketplace UI
    - Web: marketplace page with available tickets
    - Mobile: marketplace tab with filters
    - _Requirements: (future)_

- [ ] 123. Social features and groups
  - [ ] 123.1 Design social schema
    - Create friendships table
    - Create groups table and group_members
    - Create activity_feed table
    - _Requirements: (future)_
  
  - [ ] 123.2 Implement friend system
    - Send/accept/reject friend requests
    - See friends' upcoming events
    - Share tickets with friends
    - _Requirements: (future)_
  
  - [ ] 123.3 Implement groups
    - Create/join groups
    - Group event planning
    - Group ticket purchases
    - _Requirements: (future)_

- [ ] 124. Music integrations and recommendations
  - [ ] 124.1 Spotify/Apple Music integration
    - Connect music accounts
    - Import listening history
    - _Requirements: (future)_
  
  - [ ] 124.2 Event recommendations engine
    - Recommend events based on music taste
    - Collaborative filtering
    - "Because you listened to X" suggestions
    - _Requirements: (future)_

- [ ] 125. Analytics dashboards and marketing tools
  - [ ] 125.1 Company analytics dashboard
    - Sales over time charts
    - Audience demographics
    - Conversion funnel
    - _Requirements: (future)_
  
  - [ ] 125.2 Marketing tools
    - Email campaigns to past attendees
    - Promo codes and discounts
    - Early access for loyal customers
    - _Requirements: (future)_

- [ ] 126. Merch marketplace and seat selection
  - [ ] 126.1 Merch store per event/company
    - Product catalog
    - Cart and checkout
    - Order fulfillment tracking
    - _Requirements: (future)_
  
  - [ ] 126.2 Seat selection for seated venues
    - Interactive seat map
    - Real-time availability
    - Price tiers by section
    - _Requirements: (future)_

- [ ] 127. NFC wallet prototype
  - [ ] 127.1 NFC ticket delivery
    - Write ticket data to NFC tag
    - Validate via NFC tap at scanner
    - Fallback to QR if NFC unavailable
    - _Requirements: (future)_

- [ ] 128. Checkpoint — Future features (optional)
  - Features implemented if time permits
  - Each feature independently deployable
  - Does not block TFG submission


### Phase 20: Post-TFG Documentation Update (Week 29)

- [ ] 129. Update TFG.md with Phase 19 features (if implemented)
  - [ ] 129.1 Add new sections for each implemented feature
    - Marketplace section (if done)
    - Social features section (if done)
    - Music integration section (if done)
    - _Requirements: 90.4_
  
  - [ ] 129.2 Update results and conclusions
    - Add metrics for new features
    - Update future work section
    - Revise limitations
    - _Requirements: 90.4_

- [ ] 130. Update Manual_Tecnico.md
  - [ ] 130.1 Document new API endpoints and schemas
    - New GraphQL types and mutations
    - New database tables
    - New external integrations
    - _Requirements: 90.4_

- [ ] 131. Update Manual_Usuario.md
  - [ ] 131.1 Add user guides for new features
    - Marketplace usage guide
    - Social features guide
    - Screenshots for new screens
    - _Requirements: 90.2_

- [ ] 132. Regenerate PDFs and web docs
  - [ ] 132.1 Rebuild all documentation artifacts
    - Regenerate PDFs
    - Update web docs site
    - Verify all links work
    - _Requirements: 90.4_

- [ ] 133. Final checkpoint — All documentation current
  - All docs reflect the actual state of the system
  - No stale references
  - Ready for final submission (26 May deadline)

## Task Dependency Graph

```json
{
  "waves": [
    { "wave": 1, "tasks": [1, 2, 3, 4, 5, 6, 7, 8, 9] },
    { "wave": 2, "tasks": [10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21] },
    { "wave": 3, "tasks": [22, 23, 24, 25, 26, 27, 28, 29] },
    { "wave": 4, "tasks": [30, 31, 32, 33, 34] },
    { "wave": 5, "tasks": [35, 36, 37] },
    { "wave": 6, "tasks": [38, 39, 40, 41, 42, 43, 44, 45, 46, 47, 48, 49, 50, 51] },
    { "wave": 7, "tasks": [52, 53, 54, 55, 56, 57, 58, 59, 60, 61, 62] },
    { "wave": 8, "tasks": [63, 64, 65, 66, 67, 68, 69] },
    { "wave": 9, "tasks": [70, 71, 72, 73, 74, 75, 76, 77] },
    { "wave": 10, "tasks": [78, 79, 80, 81, 82, 83, 84, 85, 86] },
    { "wave": 11, "tasks": [87, 88, 89, 90, 91, 92, 93, 94, 95, 96, 97, 98, 99] },
    { "wave": 12, "tasks": [100, 101, 102, 103, 104, 105, 106, 107, 108, 109] },
    { "wave": 13, "tasks": [110, 111, 112, 113, 114] },
    { "wave": 14, "tasks": [115, 116, 117, 118, 119, 120, 121] },
    { "wave": 15, "tasks": [122, 123, 124, 125, 126, 127, 128] },
    { "wave": 16, "tasks": [129, 130, 131, 132, 133] }
  ]
}
```

```mermaid
graph TD
    P1["Phase 1: Core Infrastructure"]
    P2["Phase 2: Authentication & Authorization"]
    P3["Phase 3: User & Company Management"]
    P4["Phase 4: Event & Venue Management"]
    P5["Phase 5: Search & Discovery"]
    P6["Phase 6: Frontend Applications"]
    P7["Phase 7: Background Jobs & Notifications"]
    P8["Phase 8: Security Hardening"]
    P9["Phase 9: Monitoring & Observability"]
    P10["Phase 10: Testing & Documentation"]
    P11["Phase 11: Production Readiness"]
    P12["Phase 12: Technical Debt & Hardening"]
    P13["Phase 13: Internationalization & Translations"]
    P14["Phase 14: Deployment & Infrastructure"]
    P15["Phase 15: Complete Frontend Applications"]
    P16["Phase 16: Ticket System & Scanner"]
    P17["Phase 17: Demo Polish & TFG Presentation"]
    P18["Phase 18: TFG Academic Documentation"]
    P19["Phase 19: Future Features"]
    P20["Phase 20: Post-TFG Documentation Update"]

    P1 --> P2
    P2 --> P3
    P3 --> P4
    P4 --> P5
    P1 --> P6
    P2 --> P6
    P3 --> P6
    P4 --> P6
    P5 --> P6
    P2 --> P7
    P3 --> P7
    P4 --> P7
    P2 --> P8
    P6 --> P8
    P1 --> P9
    P6 --> P9
    P1 --> P10
    P2 --> P10
    P3 --> P10
    P4 --> P10
    P5 --> P10
    P6 --> P10
    P7 --> P10
    P8 --> P10
    P9 --> P10
    P8 --> P11
    P9 --> P11
    P10 --> P11
    P11 --> P12
    P6 --> P13
    P11 --> P14
    P6 --> P15
    P13 --> P15
    P4 --> P16
    P6 --> P16
    P15 --> P17
    P16 --> P17
    P17 --> P18
    P16 --> P19
    P19 --> P20
```
