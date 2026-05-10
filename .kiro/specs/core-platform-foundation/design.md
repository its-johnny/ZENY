# Design Document: Core Platform Foundation

## Overview

The Core Platform Foundation provides the essential infrastructure for ZENY, a cloud-based SaaS ticketing platform designed to handle 50,000 concurrent users during peak ticket drops with sub-300ms API response times (p99).

### System Context

ZENY consists of multiple client applications and a centralized backend:

- **Consumer Mobile App**: iOS/Android app built with Expo for end users to discover and purchase tickets
- **Manager Mobile App**: iOS/Android app built with Expo for event managers and staff
- **Web Platform**: Next.js 14+ web application at zeny.es for browsing and managing events
- **Backoffice**: Internal administration interface at backoffice.zeny.es for ZENY team operations
- **Backend API**: Elixir/Phoenix GraphQL API with real-time capabilities

### Design Goals

1. **Performance**: Achieve <300ms p99 API response times under 50,000 concurrent users
2. **Security**: Implement defense-in-depth with JWT authentication, RBAC, input validation, and audit logging
3. **Scalability**: Support horizontal scaling through stateless API design and distributed caching
4. **Multi-tenancy**: Enable company isolation with role-based access control
5. **Developer Experience**: Provide type-safe clients, comprehensive testing, and clear documentation
6. **Compliance**: Meet GDPR requirements with data portability, erasure, and audit trails

## Architecture

### Monorepo Management

The project uses **Nx** for monorepo management, providing:
- **Intelligent build system**: Only rebuilds affected projects
- **Computation caching**: Caches task results locally and remotely
- **Task orchestration**: Runs tasks in optimal order with parallelization
- **Code generation**: Scaffolds new apps and libraries with generators
- **Dependency graph**: Visualizes project dependencies
- **Integrated tooling**: Built-in support for TypeScript, ESLint, Jest, and more

**Nx Configuration** (nx.json):
```json
{
  "tasksRunnerOptions": {
    "default": {
      "runner": "nx/tasks-runners/default",
      "options": {
        "cacheableOperations": ["build", "test", "lint", "typecheck"]
      }
    }
  },
  "targetDefaults": {
    "build": {
      "dependsOn": ["^build"],
      "outputs": ["{projectRoot}/dist"]
    },
    "test": {
      "inputs": ["default", "^production"]
    }
  },
  "namedInputs": {
    "default": ["{projectRoot}/**/*"],
    "production": ["!{projectRoot}/**/*.spec.ts"]
  }
}
```

### High-Level Architecture


```mermaid
graph TB
    subgraph "Client Applications"
        ConsumerApp[Consumer Mobile App<br/>Expo/React Native]
        ManagerApp[Manager Mobile App<br/>Expo/React Native]
        WebApp[Web Platform<br/>Next.js 14+]
        Backoffice[Backoffice<br/>Next.js 14+]
    end
    
    subgraph "API Layer"
        LB[Load Balancer]
        API1[Phoenix API Instance 1]
        API2[Phoenix API Instance 2]
        API3[Phoenix API Instance N]
    end
    
    subgraph "Data Layer"
        PG[(PostgreSQL<br/>Primary Database)]
        Redis[(Redis<br/>Cache & Sessions)]
        Search[(Meilisearch<br/>Search Engine)]
        S3[S3-Compatible<br/>File Storage]
    end
    
    subgraph "Background Processing"
        Oban[Oban Job Queue]
    end
    
    subgraph "External Services"
        Email[Email Service]
        SMS[Twilio SMS]
        Payment[Payment Providers]
        OAuth[OAuth Providers]
    end
    
    ConsumerApp --> LB
    ManagerApp --> LB
    WebApp --> LB
    Backoffice --> LB
    
    LB --> API1
    LB --> API2
    LB --> API3
    
    API1 --> PG
    API2 --> PG
    API3 --> PG
    
    API1 --> Redis
    API2 --> Redis
    API3 --> Redis
    
    API1 --> Search
    API2 --> Search
    API3 --> Search
    
    API1 --> S3
    API2 --> S3
    API3 --> S3
    
    API1 --> Oban
    API2 --> Oban
    API3 --> Oban
    
    Oban --> Email
    Oban --> SMS
    API1 --> Payment
    API1 --> OAuth
```


### Monorepo Structure

The project uses Nx for monorepo management with the following structure:

```
zeny/
├── apps/
│   ├── api/                    # Elixir/Phoenix backend
│   │   ├── lib/
│   │   │   ├── zeny/          # Business logic
│   │   │   ├── zeny_web/      # Web layer (GraphQL, REST)
│   │   │   └── zeny_web.ex
│   │   ├── priv/
│   │   │   ├── repo/migrations/
│   │   │   └── repo/seeds.exs
│   │   ├── test/
│   │   └── mix.exs
│   ├── web/                    # Next.js web platform
│   │   ├── app/               # App router
│   │   ├── components/
│   │   ├── lib/
│   │   └── package.json
│   ├── consumer-app/           # Expo consumer mobile app
│   │   ├── app/               # Expo Router
│   │   ├── components/
│   │   └── package.json
│   ├── manager-app/            # Expo manager mobile app
│   │   ├── app/
│   │   ├── components/
│   │   └── package.json
│   └── backoffice/             # Next.js backoffice
│       ├── app/
│       ├── components/
│       └── package.json
├── packages/
│   ├── ui/                     # Shared React components (shadcn/ui)
│   ├── types/                  # Shared TypeScript types
│   ├── api-client/             # GraphQL client & generated types
│   ├── config/                 # Shared configs (ESLint, Prettier, TS)
│   └── utils/                  # Shared utilities
├── docker-compose.yml
├── nx.json
├── workspace.json
└── package.json
```

### Communication Patterns

**GraphQL for Primary API**: All client applications communicate with the backend via GraphQL for queries and mutations, providing type safety and efficient data fetching.

**REST for Webhooks**: External services (payment providers) send webhook events to REST endpoints for compatibility.

**WebSockets for Real-Time**: Phoenix Channels provide WebSocket connections for real-time features like live updates and presence tracking.

**Background Jobs**: Long-running tasks (email sending, webhook delivery, image processing) are processed asynchronously via Oban.


### Deployment Architecture

**Development**: Docker Compose orchestrates all services locally (API, PostgreSQL, Redis, Mailhog, Meilisearch).

**Staging**: Kubernetes cluster with managed services (RDS PostgreSQL, ElastiCache Redis, S3) mirroring production configuration.

**Production**: Kubernetes cluster with:
- Multiple API pods behind load balancer with auto-scaling (CPU/memory based)
- Managed PostgreSQL with read replicas
- Redis cluster for caching and session storage
- CDN for static assets and uploaded files
- Separate Oban worker pods for background processing

## Components and Interfaces

### Backend API (Elixir/Phoenix)

**Technology Stack**:
- Elixir 1.15+ with Phoenix 1.7+
- Absinthe for GraphQL
- Ecto for database access
- Guardian for JWT authentication
- Oban for background jobs
- Phoenix PubSub for real-time messaging

**Core Modules**:

1. **Zeny.Accounts**: User registration, authentication, profile management
2. **Zeny.Auth**: JWT token generation/validation, OAuth2 integration, 2FA
3. **Zeny.Companies**: Company management, manager invitations, multi-tenancy
4. **Zeny.Events**: Event CRUD, visibility management, search integration
5. **Zeny.Venues**: Venue management
6. **Zeny.Authorization**: RBAC enforcement, permission checking
7. **Zeny.Audit**: Audit log creation and querying
8. **Zeny.Storage**: File upload/download, image processing
9. **Zeny.Payments**: Payment provider abstraction
10. **Zeny.Notifications**: Email, SMS, push notification delivery

**GraphQL Schema Organization**:
- Schema defined in `lib/zeny_web/schema.ex`
- Types in `lib/zeny_web/schema/types/`
- Queries in `lib/zeny_web/resolvers/query.ex`
- Mutations in `lib/zeny_web/resolvers/mutation.ex`
- Middleware for authentication, authorization, rate limiting


### Frontend Applications

**Web Platform (Next.js)**:
- App Router with route groups: `(auth)`, `(dashboard)`, `(public)`
- Server Components for initial page loads
- Client Components for interactive features
- Apollo Client for GraphQL with automatic token refresh
- Zustand for client-side state management
- TailwindCSS + shadcn/ui for styling
- React Hook Form for form handling

**Mobile Apps (Expo)**:
- Expo Router for file-based navigation
- Apollo Client for GraphQL
- Expo SecureStore for token storage
- React Native Paper or NativeWind for UI components
- Expo Notifications for push notifications
- Expo Camera for QR code scanning (Manager App)

**Backoffice (Next.js)**:
- Similar structure to Web Platform
- Additional admin-specific components
- Data tables for user/company management
- Audit log viewer
- System health dashboard

### Shared Packages

**@zeny/ui**: Reusable React components built with shadcn/ui, including Button, Input, Card, Dialog, Form components with consistent styling.

**@zeny/types**: TypeScript type definitions shared across frontend apps, including domain models and utility types.

**@zeny/api-client**: GraphQL client configuration, generated types from schema, and React hooks for queries/mutations.

**@zeny/config**: Shared ESLint, Prettier, and TypeScript configurations for consistent code style.

**@zeny/utils**: Shared utility functions for date formatting, validation, string manipulation.


## Data Models

### Entity-Relationship Diagram

```mermaid
erDiagram
    users ||--o{ user_company_roles : has
    users ||--o{ refresh_tokens : has
    users ||--o{ sessions : has
    users ||--o{ audit_logs : creates
    users ||--o{ two_factor_auth : has
    
    companies ||--o{ user_company_roles : has
    companies ||--o{ events : owns
    companies ||--o{ venues : owns
    
    events }o--|| venues : "held at"
    events }o--|| companies : "owned by"
    
    user_company_roles }o--|| users : belongs_to
    user_company_roles }o--|| companies : belongs_to

    users {
        uuid id PK
        string email UK
        string username UK
        string password_hash
        string phone
        boolean phone_verified
        string avatar_url
        string language
        string theme
        jsonb notification_preferences
        timestamp verified_at
        timestamp locked_until
        int failed_login_attempts
        timestamp created_at
        timestamp updated_at
    }
    
    companies {
        uuid id PK
        string name
        text description
        string logo_url
        string contact_email
        string website
        jsonb settings
        timestamp created_at
        timestamp updated_at
    }
    
    user_company_roles {
        uuid id PK
        uuid user_id FK
        uuid company_id FK
        string role
        timestamp created_at
        index user_company_idx
    }
    
    events {
        uuid id PK
        uuid company_id FK
        uuid venue_id FK
        string title
        text description
        string category
        string[] tags
        timestamp start_date
        timestamp end_date
        string visibility
        jsonb metadata
        timestamp created_at
        timestamp updated_at
    }
    
    venues {
        uuid id PK
        uuid company_id FK
        string name
        text address
        int capacity
        string layout_type
        decimal latitude
        decimal longitude
        jsonb metadata
        timestamp created_at
        timestamp updated_at
    }
    
    refresh_tokens {
        uuid id PK
        uuid user_id FK
        string token_hash UK
        jsonb device_info
        timestamp expires_at
        timestamp created_at
        index user_expires_idx
    }
    
    sessions {
        uuid id PK
        uuid user_id FK
        string device_type
        string device_name
        string ip_address
        text user_agent
        timestamp last_active_at
        timestamp created_at
    }
    
    two_factor_auth {
        uuid id PK
        uuid user_id FK UK
        string secret_encrypted
        string[] backup_codes_encrypted
        boolean enabled
        timestamp created_at
        timestamp updated_at
    }
    
    audit_logs {
        uuid id PK
        uuid user_id FK
        string action
        string resource_type
        uuid resource_id
        jsonb metadata
        timestamp created_at
        index user_created_idx
        index resource_idx
    }
    
    invitations {
        uuid id PK
        uuid company_id FK
        string email
        string role
        string token_hash UK
        uuid invited_by_id FK
        timestamp expires_at
        timestamp accepted_at
        timestamp created_at
    }
    
    password_reset_tokens {
        uuid id PK
        uuid user_id FK
        string token_hash UK
        timestamp expires_at
        timestamp used_at
        timestamp created_at
    }
    
    phone_verification_codes {
        uuid id PK
        string phone
        string code_hash
        int attempts
        timestamp expires_at
        timestamp verified_at
        timestamp created_at
    }
```


### Database Schema Details

#### users table

```sql
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email VARCHAR(255) NOT NULL UNIQUE,
  username VARCHAR(50) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  phone VARCHAR(20),
  phone_verified BOOLEAN DEFAULT FALSE,
  avatar_url TEXT,
  language VARCHAR(2) DEFAULT 'ES',
  theme VARCHAR(10) DEFAULT 'dark',
  notification_preferences JSONB DEFAULT '{"email": true, "push": true, "sms": false}'::jsonb,
  global_role VARCHAR(20) DEFAULT 'USER',
  verified_at TIMESTAMP,
  locked_until TIMESTAMP,
  failed_login_attempts INT DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW(),
  
  CONSTRAINT email_format CHECK (email ~* '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$'),
  CONSTRAINT username_length CHECK (char_length(username) >= 3),
  CONSTRAINT language_valid CHECK (language IN ('ES', 'EN')),
  CONSTRAINT theme_valid CHECK (theme IN ('dark', 'light')),
  CONSTRAINT global_role_valid CHECK (global_role IN ('USER', 'SUPPORT', 'SUPERADMIN'))
);

CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_username ON users(username);
CREATE INDEX idx_users_phone ON users(phone) WHERE phone IS NOT NULL;
CREATE INDEX idx_users_global_role ON users(global_role) WHERE global_role != 'USER';
```

#### companies table

```sql
CREATE TABLE companies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(255) NOT NULL,
  description TEXT,
  logo_url TEXT,
  contact_email VARCHAR(255) NOT NULL,
  website TEXT,
  settings JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW(),
  
  CONSTRAINT contact_email_format CHECK (contact_email ~* '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$')
);

CREATE INDEX idx_companies_name ON companies(name);
```


#### user_company_roles table

```sql
CREATE TABLE user_company_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  company_id UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  role VARCHAR(20) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  
  CONSTRAINT role_valid CHECK (role IN ('MANAGER', 'COMPANY_ADMIN')),
  CONSTRAINT unique_user_company UNIQUE (user_id, company_id)
);

CREATE INDEX idx_user_company_roles_user ON user_company_roles(user_id);
CREATE INDEX idx_user_company_roles_company ON user_company_roles(company_id);
```

#### events table

```sql
CREATE TABLE events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  venue_id UUID REFERENCES venues(id) ON DELETE SET NULL,
  title VARCHAR(255) NOT NULL,
  description TEXT,
  category VARCHAR(50),
  tags TEXT[] DEFAULT ARRAY[]::TEXT[],
  start_date TIMESTAMPTZ NOT NULL,
  end_date TIMESTAMPTZ NOT NULL,
  visibility VARCHAR(20) DEFAULT 'draft',
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW(),
  
  CONSTRAINT visibility_valid CHECK (visibility IN ('draft', 'published', 'archived')),
  CONSTRAINT dates_valid CHECK (start_date < end_date)
);

CREATE INDEX idx_events_company ON events(company_id);
CREATE INDEX idx_events_venue ON events(venue_id);
CREATE INDEX idx_events_visibility ON events(visibility);
CREATE INDEX idx_events_start_date ON events(start_date);
CREATE INDEX idx_events_category ON events(category);
CREATE INDEX idx_events_tags ON events USING GIN(tags);
```

#### venues table

```sql
CREATE TABLE venues (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  name VARCHAR(255) NOT NULL,
  address TEXT NOT NULL,
  capacity INT,
  layout_type VARCHAR(20),
  latitude DECIMAL(10, 8),
  longitude DECIMAL(11, 8),
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW(),
  
  CONSTRAINT layout_type_valid CHECK (layout_type IN ('general_admission', 'seated', 'mixed')),
  CONSTRAINT capacity_positive CHECK (capacity IS NULL OR capacity > 0)
);

CREATE INDEX idx_venues_company ON venues(company_id);
CREATE INDEX idx_venues_location ON venues(latitude, longitude) WHERE latitude IS NOT NULL AND longitude IS NOT NULL;
```


#### refresh_tokens table

```sql
CREATE TABLE refresh_tokens (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash VARCHAR(255) NOT NULL UNIQUE,
  device_info JSONB,
  expires_at TIMESTAMP NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_refresh_tokens_user_expires ON refresh_tokens(user_id, expires_at);
CREATE INDEX idx_refresh_tokens_expires ON refresh_tokens(expires_at);
```

#### sessions table

```sql
CREATE TABLE sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  device_type VARCHAR(20),
  device_name VARCHAR(100),
  ip_address INET,
  user_agent TEXT,
  last_active_at TIMESTAMP NOT NULL DEFAULT NOW(),
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_sessions_user ON sessions(user_id);
CREATE INDEX idx_sessions_last_active ON sessions(last_active_at);
```

#### two_factor_auth table

```sql
CREATE TABLE two_factor_auth (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  secret_encrypted TEXT NOT NULL,
  backup_codes_encrypted TEXT[] NOT NULL,
  enabled BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_two_factor_auth_user ON two_factor_auth(user_id);
```

#### audit_logs table

```sql
CREATE TABLE audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  action VARCHAR(100) NOT NULL,
  resource_type VARCHAR(50) NOT NULL,
  resource_id UUID,
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_audit_logs_user_created ON audit_logs(user_id, created_at);
CREATE INDEX idx_audit_logs_resource ON audit_logs(resource_type, resource_id);
CREATE INDEX idx_audit_logs_created ON audit_logs(created_at);
```


#### invitations table

```sql
CREATE TABLE invitations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  email VARCHAR(255) NOT NULL,
  role VARCHAR(20) NOT NULL,
  token_hash VARCHAR(255) NOT NULL UNIQUE,
  invited_by_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at TIMESTAMP NOT NULL,
  accepted_at TIMESTAMP,
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  
  CONSTRAINT role_valid CHECK (role IN ('MANAGER', 'COMPANY_ADMIN'))
);

CREATE INDEX idx_invitations_company ON invitations(company_id);
CREATE INDEX idx_invitations_email ON invitations(email);
CREATE INDEX idx_invitations_expires ON invitations(expires_at);
```

#### password_reset_tokens table

```sql
CREATE TABLE password_reset_tokens (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash VARCHAR(255) NOT NULL UNIQUE,
  expires_at TIMESTAMP NOT NULL,
  used_at TIMESTAMP,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_password_reset_tokens_user ON password_reset_tokens(user_id);
CREATE INDEX idx_password_reset_tokens_expires ON password_reset_tokens(expires_at);
```

#### phone_verification_codes table

```sql
CREATE TABLE phone_verification_codes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  phone VARCHAR(20) NOT NULL,
  code_hash VARCHAR(255) NOT NULL,
  attempts INT DEFAULT 0,
  expires_at TIMESTAMP NOT NULL,
  verified_at TIMESTAMP,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_phone_verification_codes_phone ON phone_verification_codes(phone);
CREATE INDEX idx_phone_verification_codes_expires ON phone_verification_codes(expires_at);
```

### Migration Strategy

Migrations are managed using Ecto and follow these principles:

1. **Sequential Versioning**: Migrations are timestamped and run in order
2. **Idempotency**: Migrations can be safely re-run without side effects
3. **Rollback Support**: Each migration includes up and down functions
4. **Data Preservation**: Schema changes preserve existing data
5. **Zero-Downtime**: Production migrations avoid locking tables for extended periods


## Authentication & Authorization Architecture

### JWT Token Flow

```mermaid
sequenceDiagram
    participant Client
    participant API
    participant DB
    participant Redis
    
    Client->>API: POST /graphql (login mutation)
    API->>DB: Verify credentials
    DB-->>API: User data
    API->>API: Generate Access Token (RS256, 15min)
    API->>API: Generate Refresh Token (random, 7 days)
    API->>DB: Store refresh token hash
    API->>DB: Create session record
    API-->>Client: {accessToken, refreshToken}
    
    Note over Client: Store tokens securely
    
    Client->>API: GraphQL query with Access Token
    API->>API: Verify Access Token signature
    API->>Redis: Check token blacklist
    API->>API: Extract user ID & roles
    API->>API: Execute query
    API-->>Client: Query result
    
    Note over Client: Access Token expires
    
    Client->>API: POST /graphql (refreshToken mutation)
    API->>DB: Verify refresh token hash
    DB-->>API: Token valid
    API->>API: Generate new Access Token
    API->>API: Generate new Refresh Token
    API->>DB: Invalidate old refresh token
    API->>DB: Store new refresh token hash
    API-->>Client: {accessToken, refreshToken}
```

### Token Structure

**Access Token (JWT)**:
```json
{
  "sub": "user-uuid",
  "email": "user@example.com",
  "global_role": "USER",
  "company_roles": [
    {"company_id": "company-uuid", "role": "COMPANY_ADMIN"}
  ],
  "iat": 1234567890,
  "exp": 1234568790,
  "iss": "zeny-api",
  "aud": "zeny-clients"
}
```

**Refresh Token**: Cryptographically random 256-bit token, stored as bcrypt hash in database.


### OAuth2 Integration

**Supported Providers**: Google, Apple Sign-In

**OAuth Flow**:
1. Client initiates OAuth with provider
2. Provider redirects to callback URL with authorization code
3. API exchanges code for provider access token
4. API fetches user profile from provider
5. API creates or updates user account
6. API generates ZENY access and refresh tokens
7. API returns tokens to client

**Implementation**:
- Use `ueberauth` library with provider-specific strategies
- Store provider user ID in `oauth_identities` table (future enhancement)
- Link OAuth accounts to existing email if verified

### Two-Factor Authentication (2FA)

**TOTP Implementation**:
- Use `nimble_totp` library for TOTP generation/verification
- 30-second time step, 6-digit codes
- QR code generated with `eqrcode` library
- Secret encrypted at rest using application encryption key

**2FA Flow**:
```mermaid
sequenceDiagram
    participant Client
    participant API
    participant DB
    participant Authenticator
    
    Note over Client,Authenticator: Setup Phase
    Client->>API: Enable 2FA request
    API->>API: Generate TOTP secret
    API->>DB: Store encrypted secret (disabled)
    API->>API: Generate QR code
    API->>API: Generate backup codes
    API-->>Client: {qrCode, backupCodes}
    Client->>Authenticator: Scan QR code
    Client->>API: Verify with TOTP code
    API->>API: Validate TOTP code
    API->>DB: Enable 2FA
    API-->>Client: 2FA enabled
    
    Note over Client,Authenticator: Login Phase
    Client->>API: Login with credentials
    API->>DB: Verify credentials
    API->>DB: Check if 2FA enabled
    API-->>Client: 2FA required
    Client->>Authenticator: Get TOTP code
    Client->>API: Submit TOTP code
    API->>API: Validate TOTP code
    API->>API: Generate tokens
    API-->>Client: {accessToken, refreshToken}
```


### Role-Based Access Control (RBAC)

**Role Hierarchy**:

```
SUPERADMIN (global)
  └─ Full system access
  └─ User management
  └─ Company management
  └─ Audit log access

SUPPORT (global)
  └─ Read-only access to most resources
  └─ User support actions
  └─ Limited audit log access

COMPANY_ADMIN (company-scoped)
  └─ Full company management
  └─ Manager invitation/removal
  └─ Event management
  └─ Venue management

MANAGER (company-scoped)
  └─ Event management for assigned company
  └─ Venue management for assigned company
  └─ Read-only company info

USER (global, default)
  └─ Profile management
  └─ Event browsing
  └─ Ticket purchasing (future)
```

**Permission Checking**:

```elixir
# Middleware in GraphQL resolver
def authorize(resolution, opts) do
  required_role = Keyword.get(opts, :role)
  required_permission = Keyword.get(opts, :permission)
  
  with {:ok, user} <- get_current_user(resolution),
       :ok <- check_role(user, required_role),
       :ok <- check_permission(user, required_permission) do
    resolution
  else
    {:error, reason} -> 
      resolution
      |> Absinthe.Resolution.put_result({:error, reason})
  end
end

# Usage in schema
field :create_event, :event do
  arg :input, non_null(:create_event_input)
  middleware Authorize, role: :manager, permission: :create_event
  resolve &Resolvers.Event.create/2
end
```

**Context-Based Authorization**:
- Company-scoped operations verify user has role for specific company
- Resource ownership checked before modification
- Audit logs record all authorization decisions


### Session Management

**Session Lifecycle**:
1. Created on successful authentication
2. Updated on each API request (last_active_at)
3. Revoked on logout or token refresh
4. Automatically cleaned up after 30 days of inactivity

**Session Limits**:
- Maximum 10 active sessions per user
- Oldest sessions automatically revoked when limit exceeded
- Users can manually revoke individual sessions

**Device Tracking**:
- Device type (mobile, web, tablet)
- Device name (parsed from user agent)
- IP address
- User agent string

## API Design

### GraphQL Schema

#### Core Types

```graphql
scalar DateTime
scalar JSON

enum Role {
  USER
  SUPPORT
  SUPERADMIN
  MANAGER
  COMPANY_ADMIN
}

enum EventVisibility {
  DRAFT
  PUBLISHED
  ARCHIVED
}

enum VenueLayoutType {
  GENERAL_ADMISSION
  SEATED
  MIXED
}

enum Language {
  ES
  EN
}

enum Theme {
  DARK
  LIGHT
}

type User {
  id: ID!
  email: String!
  username: String!
  phone: String
  phoneVerified: Boolean!
  avatarUrl: String
  language: Language!
  theme: Theme!
  notificationPreferences: NotificationPreferences!
  globalRole: Role!
  companyRoles: [CompanyRole!]!
  verified: Boolean!
  createdAt: DateTime!
  updatedAt: DateTime!
}

type NotificationPreferences {
  email: Boolean!
  push: Boolean!
  sms: Boolean!
}

type CompanyRole {
  company: Company!
  role: Role!
  createdAt: DateTime!
}

type Company {
  id: ID!
  name: String!
  description: String
  logoUrl: String
  contactEmail: String!
  website: String
  settings: JSON!
  createdAt: DateTime!
  updatedAt: DateTime!
}

type Event {
  id: ID!
  company: Company!
  venue: Venue
  title: String!
  description: String
  category: String
  tags: [String!]!
  startDate: DateTime!
  endDate: DateTime!
  visibility: EventVisibility!
  metadata: JSON!
  createdAt: DateTime!
  updatedAt: DateTime!
}

type Venue {
  id: ID!
  company: Company!
  name: String!
  address: String!
  capacity: Int
  layoutType: VenueLayoutType
  latitude: Float
  longitude: Float
  metadata: JSON!
  createdAt: DateTime!
  updatedAt: DateTime!
}

type Session {
  id: ID!
  deviceType: String
  deviceName: String
  ipAddress: String
  userAgent: String
  lastActiveAt: DateTime!
  createdAt: DateTime!
}

type AuthPayload {
  accessToken: String!
  refreshToken: String!
  user: User!
}

type TwoFactorSetup {
  secret: String!
  qrCode: String!
  backupCodes: [String!]!
}
```


#### Queries

```graphql
type Query {
  # User queries
  currentUser: User
  user(id: ID!): User
  
  # Company queries
  company(id: ID!): Company
  companies(
    limit: Int = 20
    offset: Int = 0
  ): CompanyConnection!
  
  # Event queries
  event(id: ID!): Event
  events(
    companyId: ID
    category: String
    startDateFrom: DateTime
    startDateTo: DateTime
    visibility: EventVisibility
    search: String
    limit: Int = 20
    offset: Int = 0
  ): EventConnection!
  
  # Venue queries
  venue(id: ID!): Venue
  venues(
    companyId: ID
    limit: Int = 20
    offset: Int = 0
  ): VenueConnection!
  
  # Session queries
  mySessions: [Session!]!
  
  # Admin queries (SUPERADMIN/SUPPORT only)
  auditLogs(
    userId: ID
    resourceType: String
    resourceId: ID
    actionType: String
    from: DateTime
    to: DateTime
    limit: Int = 50
    offset: Int = 0
  ): AuditLogConnection!
}

type CompanyConnection {
  nodes: [Company!]!
  totalCount: Int!
  hasNextPage: Boolean!
}

type EventConnection {
  nodes: [Event!]!
  totalCount: Int!
  hasNextPage: Boolean!
}

type VenueConnection {
  nodes: [Venue!]!
  totalCount: Int!
  hasNextPage: Boolean!
}

type AuditLogConnection {
  nodes: [AuditLog!]!
  totalCount: Int!
  hasNextPage: Boolean!
}

type AuditLog {
  id: ID!
  user: User
  action: String!
  resourceType: String!
  resourceId: ID
  metadata: JSON!
  createdAt: DateTime!
}
```


#### Mutations

```graphql
type Mutation {
  # Authentication
  register(input: RegisterInput!): AuthPayload!
  login(input: LoginInput!): AuthPayload!
  loginWithOAuth(input: OAuthLoginInput!): AuthPayload!
  refreshToken(refreshToken: String!): AuthPayload!
  logout: Boolean!
  
  # Password management
  requestPasswordReset(email: String!): Boolean!
  resetPassword(input: ResetPasswordInput!): Boolean!
  changePassword(input: ChangePasswordInput!): Boolean!
  
  # 2FA
  enable2FA: TwoFactorSetup!
  verify2FA(code: String!): Boolean!
  disable2FA(password: String!): Boolean!
  
  # Phone verification
  sendPhoneVerification(phone: String!): Boolean!
  verifyPhone(input: VerifyPhoneInput!): Boolean!
  
  # Profile management
  updateProfile(input: UpdateProfileInput!): User!
  uploadAvatar(file: Upload!): User!
  deleteAccount(password: String!): Boolean!
  exportData: DataExport!
  
  # Session management
  revokeSession(sessionId: ID!): Boolean!
  
  # Company management
  createCompany(input: CreateCompanyInput!): Company!
  updateCompany(id: ID!, input: UpdateCompanyInput!): Company!
  uploadCompanyLogo(companyId: ID!, file: Upload!): Company!
  
  # Manager invitations
  inviteManager(input: InviteManagerInput!): Invitation!
  acceptInvitation(token: String!): CompanyRole!
  removeManager(companyId: ID!, userId: ID!): Boolean!
  
  # Event management
  createEvent(input: CreateEventInput!): Event!
  updateEvent(id: ID!, input: UpdateEventInput!): Event!
  publishEvent(id: ID!): Event!
  archiveEvent(id: ID!): Event!
  deleteEvent(id: ID!): Boolean!
  
  # Venue management
  createVenue(input: CreateVenueInput!): Venue!
  updateVenue(id: ID!, input: UpdateVenueInput!): Venue!
  deleteVenue(id: ID!): Boolean!
  
  # Feedback
  submitFeedback(input: FeedbackInput!): Boolean!
}
```


#### Input Types

```graphql
input RegisterInput {
  email: String!
  username: String!
  password: String!
  language: Language
  theme: Theme
}

input LoginInput {
  email: String!
  password: String!
  twoFactorCode: String
}

input OAuthLoginInput {
  provider: String!
  code: String!
  redirectUri: String!
}

input ResetPasswordInput {
  token: String!
  newPassword: String!
}

input ChangePasswordInput {
  currentPassword: String!
  newPassword: String!
}

input VerifyPhoneInput {
  phone: String!
  code: String!
}

input UpdateProfileInput {
  username: String
  email: String
  phone: String
  language: Language
  theme: Theme
  notificationPreferences: NotificationPreferencesInput
}

input NotificationPreferencesInput {
  email: Boolean
  push: Boolean
  sms: Boolean
}

input CreateCompanyInput {
  name: String!
  description: String
  contactEmail: String!
  website: String
}

input UpdateCompanyInput {
  name: String
  description: String
  contactEmail: String
  website: String
  settings: JSON
}

input InviteManagerInput {
  companyId: ID!
  email: String!
  role: Role!
}

input CreateEventInput {
  companyId: ID!
  venueId: ID
  title: String!
  description: String
  category: String
  tags: [String!]
  startDate: DateTime!
  endDate: DateTime!
}

input UpdateEventInput {
  venueId: ID
  title: String
  description: String
  category: String
  tags: [String!]
  startDate: DateTime
  endDate: DateTime
  metadata: JSON
}

input CreateVenueInput {
  companyId: ID!
  name: String!
  address: String!
  capacity: Int
  layoutType: VenueLayoutType
  latitude: Float
  longitude: Float
}

input UpdateVenueInput {
  name: String
  address: String
  capacity: Int
  layoutType: VenueLayoutType
  latitude: Float
  longitude: Float
  metadata: JSON
}

input FeedbackInput {
  category: String!
  message: String!
  attachments: [Upload!]
}

type DataExport {
  url: String!
  expiresAt: DateTime!
}

type Invitation {
  id: ID!
  company: Company!
  email: String!
  role: Role!
  expiresAt: DateTime!
  createdAt: DateTime!
}
```


### REST API for Webhooks

**Endpoint Structure**: `/api/v1/webhooks/:provider`

**Supported Providers**:
- `/api/v1/webhooks/stripe`
- `/api/v1/webhooks/redsys`
- `/api/v1/webhooks/paypal`
- `/api/v1/webhooks/revolut`
- `/api/v1/webhooks/google-pay`
- `/api/v1/webhooks/apple-pay`

**Webhook Processing**:
1. Verify signature using provider-specific secret
2. Parse webhook payload
3. Enqueue Oban job for async processing
4. Return 200 OK immediately
5. Process webhook in background with retry logic

**Example Webhook Handler**:
```elixir
defmodule ZenyWeb.WebhookController do
  use ZenyWeb, :controller
  
  def stripe(conn, params) do
    with {:ok, signature} <- get_signature(conn),
         {:ok, event} <- Stripe.Webhook.construct_event(params, signature),
         {:ok, _job} <- enqueue_webhook_job("stripe", event) do
      send_resp(conn, 200, "OK")
    else
      {:error, _reason} -> send_resp(conn, 400, "Invalid signature")
    end
  end
end
```

### Authentication Middleware

**GraphQL Context Builder**:
```elixir
def build_context(conn) do
  with ["Bearer " <> token] <- get_req_header(conn, "authorization"),
       {:ok, claims} <- Guardian.decode_and_verify(token),
       {:ok, user} <- load_user(claims["sub"]) do
    %{current_user: user, claims: claims}
  else
    _ -> %{}
  end
end
```

**Authorization Middleware**:
```elixir
defmodule ZenyWeb.Middleware.Authorize do
  @behaviour Absinthe.Middleware
  
  def call(resolution, opts) do
    case resolution.context do
      %{current_user: user} ->
        authorize_user(resolution, user, opts)
      _ ->
        resolution
        |> Absinthe.Resolution.put_result({:error, "Unauthenticated"})
    end
  end
  
  defp authorize_user(resolution, user, opts) do
    required_role = Keyword.get(opts, :role)
    
    if has_role?(user, required_role) do
      resolution
    else
      resolution
      |> Absinthe.Resolution.put_result({:error, "Unauthorized"})
    end
  end
end
```


### Rate Limiting Strategy

**Implementation**: Use `Hammer` library with Redis backend for distributed rate limiting.

**Rate Limit Tiers**:

| Endpoint Type | Unauthenticated | Authenticated | SUPERADMIN |
|--------------|-----------------|---------------|------------|
| General API | 100/min | 1000/min | 5000/min |
| Authentication | 5/15min | N/A | N/A |
| Password Reset | 3/hour | N/A | N/A |
| Phone Verification | 3/5min | 3/5min | N/A |
| File Upload | N/A | 10/min | 50/min |
| Search | 30/min | 100/min | 500/min |

**Rate Limit Headers**:
```
X-RateLimit-Limit: 1000
X-RateLimit-Remaining: 999
X-RateLimit-Reset: 1234567890
```

**Rate Limit Middleware**:
```elixir
defmodule ZenyWeb.Plugs.RateLimit do
  import Plug.Conn
  
  def init(opts), do: opts
  
  def call(conn, opts) do
    limit = Keyword.get(opts, :limit, 100)
    window = Keyword.get(opts, :window, 60_000)
    identifier = get_identifier(conn)
    
    case Hammer.check_rate("api:#{identifier}", window, limit) do
      {:allow, count} ->
        conn
        |> put_resp_header("x-ratelimit-limit", to_string(limit))
        |> put_resp_header("x-ratelimit-remaining", to_string(limit - count))
        
      {:deny, _limit} ->
        conn
        |> put_resp_header("retry-after", "60")
        |> send_resp(429, "Rate limit exceeded")
        |> halt()
    end
  end
  
  defp get_identifier(conn) do
    case conn.assigns[:current_user] do
      %{id: user_id} -> "user:#{user_id}"
      _ -> "ip:#{get_ip(conn)}"
    end
  end
end
```

### Error Handling Patterns

**Error Code Enumeration**:
```elixir
defmodule Zeny.ErrorCodes do
  @error_codes %{
    authentication_failed: "AUTHENTICATION_FAILED",
    authorization_failed: "AUTHORIZATION_FAILED",
    validation_error: "VALIDATION_ERROR",
    not_found: "NOT_FOUND",
    rate_limited: "RATE_LIMITED",
    internal_error: "INTERNAL_ERROR",
    conflict: "CONFLICT",
    expired_token: "EXPIRED_TOKEN",
    invalid_token: "INVALID_TOKEN"
  }
  
  def get(key), do: Map.get(@error_codes, key)
end
```

**GraphQL Error Format**:
```json
{
  "errors": [
    {
      "message": "Invalid email format",
      "extensions": {
        "code": "VALIDATION_ERROR",
        "field": "email",
        "details": {
          "email": ["must be a valid email address"]
        }
      }
    }
  ]
}
```


## Real-time Communication

### Phoenix Channels Setup

**Channel Structure**:
```elixir
defmodule ZenyWeb.UserSocket do
  use Phoenix.Socket
  
  channel "user:*", ZenyWeb.UserChannel
  channel "event:*", ZenyWeb.EventChannel
  channel "company:*", ZenyWeb.CompanyChannel
  
  def connect(%{"token" => token}, socket, _connect_info) do
    case Guardian.decode_and_verify(token) do
      {:ok, claims} ->
        {:ok, assign(socket, :user_id, claims["sub"])}
      {:error, _reason} ->
        :error
    end
  end
  
  def connect(_params, _socket, _connect_info), do: :error
  
  def id(socket), do: "user:#{socket.assigns.user_id}"
end
```

**User Channel** (for notifications, session updates):
```elixir
defmodule ZenyWeb.UserChannel do
  use Phoenix.Channel
  
  def join("user:" <> user_id, _params, socket) do
    if socket.assigns.user_id == user_id do
      {:ok, socket}
    else
      {:error, %{reason: "unauthorized"}}
    end
  end
  
  def handle_in("ping", _payload, socket) do
    {:reply, {:ok, %{pong: true}}, socket}
  end
end
```

**Event Channel** (for live event updates):
```elixir
defmodule ZenyWeb.EventChannel do
  use Phoenix.Channel
  
  def join("event:" <> event_id, _params, socket) do
    # Verify event is published or user has access
    if can_access_event?(socket.assigns.user_id, event_id) do
      {:ok, socket}
    else
      {:error, %{reason: "unauthorized"}}
    end
  end
  
  def handle_in("subscribe_updates", _payload, socket) do
    # Subscribe to event updates
    {:noreply, socket}
  end
end
```

### PubSub Architecture

**Broadcasting Events**:
```elixir
# Broadcast to specific user
Phoenix.PubSub.broadcast(
  Zeny.PubSub,
  "user:#{user_id}",
  {:notification, %{type: "email_verified", message: "Email verified successfully"}}
)

# Broadcast to event subscribers
Phoenix.PubSub.broadcast(
  Zeny.PubSub,
  "event:#{event_id}",
  {:event_updated, %{event_id: event_id, changes: changes}}
)

# Broadcast to company members
Phoenix.PubSub.broadcast(
  Zeny.PubSub,
  "company:#{company_id}",
  {:manager_added, %{user_id: user_id, role: role}}
)
```

**Presence Tracking**:
```elixir
defmodule ZenyWeb.Presence do
  use Phoenix.Presence,
    otp_app: :zeny,
    pubsub_server: Zeny.PubSub
end

# Track user presence
ZenyWeb.Presence.track(
  socket,
  socket.assigns.user_id,
  %{
    online_at: System.system_time(:second),
    device: socket.assigns.device_type
  }
)
```


## Caching Strategy

### Redis Cache Architecture

**Cache Layers**:

1. **User Profile Cache** (TTL: 5 minutes)
   - Key: `user:#{user_id}`
   - Invalidate on: profile update, role change

2. **Event Listings Cache** (TTL: 1 minute)
   - Key: `events:list:#{filters_hash}`
   - Invalidate on: event publish, update, archive

3. **Venue Data Cache** (TTL: 10 minutes)
   - Key: `venue:#{venue_id}`
   - Invalidate on: venue update

4. **Company Data Cache** (TTL: 10 minutes)
   - Key: `company:#{company_id}`
   - Invalidate on: company update

5. **Session Data Cache** (TTL: 15 minutes, matches access token)
   - Key: `session:#{user_id}`
   - Invalidate on: logout, token refresh

**Cache-Aside Pattern**:
```elixir
defmodule Zeny.Cache do
  def fetch(key, ttl, fallback_fn) do
    case Redix.command(:redix, ["GET", key]) do
      {:ok, nil} ->
        value = fallback_fn.()
        set(key, value, ttl)
        value
        
      {:ok, cached} ->
        Jason.decode!(cached)
        
      {:error, _reason} ->
        # Redis unavailable, fallback to direct fetch
        fallback_fn.()
    end
  end
  
  def set(key, value, ttl) do
    encoded = Jason.encode!(value)
    Redix.command(:redix, ["SETEX", key, ttl, encoded])
  end
  
  def invalidate(key) do
    Redix.command(:redix, ["DEL", key])
  end
  
  def invalidate_pattern(pattern) do
    # Use SCAN for safe pattern deletion
    scan_and_delete(pattern)
  end
end
```

**Cache Invalidation Strategy**:
- Write-through: Update cache immediately after database write
- Pattern-based: Invalidate related caches using key patterns
- Event-driven: Use PubSub to coordinate cache invalidation across instances


## Background Job Processing

### Oban Configuration

**Queue Setup**:
```elixir
config :zeny, Oban,
  repo: Zeny.Repo,
  plugins: [
    {Oban.Plugins.Pruner, max_age: 60 * 60 * 24 * 7}, # Keep jobs for 7 days
    {Oban.Plugins.Cron, crontab: [
      {"0 2 * * *", Zeny.Workers.CleanupExpiredTokens},
      {"0 3 * * *", Zeny.Workers.CleanupExpiredSessions},
      {"0 4 * * 0", Zeny.Workers.BackupDatabase}
    ]}
  ],
  queues: [
    default: 10,
    emails: 20,
    webhooks: 15,
    notifications: 25,
    images: 10,
    exports: 5
  ]
```

**Job Types**:

1. **Email Jobs** (queue: emails, priority: 1)
   - Welcome email
   - Password reset
   - Invitation email
   - Account deletion confirmation

2. **Webhook Jobs** (queue: webhooks, priority: 2)
   - Payment webhook processing
   - OAuth callback processing

3. **Notification Jobs** (queue: notifications, priority: 1)
   - Push notifications
   - SMS notifications

4. **Image Processing Jobs** (queue: images, priority: 3)
   - Avatar resizing
   - Logo optimization
   - Thumbnail generation

5. **Export Jobs** (queue: exports, priority: 3)
   - Data export generation
   - Report generation

**Example Worker**:
```elixir
defmodule Zeny.Workers.SendEmailWorker do
  use Oban.Worker,
    queue: :emails,
    max_attempts: 5,
    priority: 1
  
  @impl Oban.Worker
  def perform(%Oban.Job{args: %{"type" => "welcome", "user_id" => user_id}}) do
    user = Zeny.Accounts.get_user!(user_id)
    Zeny.Mailer.send_welcome_email(user)
    :ok
  end
  
  def perform(%Oban.Job{args: %{"type" => "password_reset", "user_id" => user_id, "token" => token}}) do
    user = Zeny.Accounts.get_user!(user_id)
    Zeny.Mailer.send_password_reset_email(user, token)
    :ok
  end
end
```

**Retry Strategy**:
- Exponential backoff: 15s, 30s, 1m, 5m, 15m
- Max attempts: 5
- Dead letter queue for failed jobs after max attempts


## Security Implementation

### Input Validation and Sanitization

**Ecto Changeset Validation**:
```elixir
defmodule Zeny.Accounts.User do
  use Ecto.Schema
  import Ecto.Changeset
  
  schema "users" do
    field :email, :string
    field :username, :string
    field :password, :string, virtual: true
    field :password_hash, :string
    # ... other fields
  end
  
  def registration_changeset(user, attrs) do
    user
    |> cast(attrs, [:email, :username, :password])
    |> validate_required([:email, :username, :password])
    |> validate_format(:email, ~r/^[^\s]+@[^\s]+\.[^\s]+$/)
    |> validate_length(:username, min: 3, max: 50)
    |> validate_length(:password, min: 8, max: 128)
    |> validate_password_strength()
    |> unique_constraint(:email)
    |> unique_constraint(:username)
    |> put_password_hash()
  end
  
  defp validate_password_strength(changeset) do
    password = get_change(changeset, :password)
    
    cond do
      is_nil(password) -> changeset
      String.length(password) < 8 -> add_error(changeset, :password, "must be at least 8 characters")
      not String.match?(password, ~r/[a-z]/) -> add_error(changeset, :password, "must contain lowercase letter")
      not String.match?(password, ~r/[A-Z]/) -> add_error(changeset, :password, "must contain uppercase letter")
      not String.match?(password, ~r/[0-9]/) -> add_error(changeset, :password, "must contain number")
      true -> changeset
    end
  end
  
  defp put_password_hash(changeset) do
    case changeset do
      %Ecto.Changeset{valid?: true, changes: %{password: password}} ->
        put_change(changeset, :password_hash, Bcrypt.hash_pwd_salt(password))
      _ ->
        changeset
    end
  end
end
```

**String Sanitization**:
```elixir
defmodule Zeny.Sanitizer do
  def sanitize_html(html) do
    HtmlSanitizeEx.basic_html(html)
  end
  
  def sanitize_string(string) do
    string
    |> String.trim()
    |> String.replace(~r/[\x00-\x1F\x7F]/, "") # Remove control characters
    |> String.slice(0, 10_000) # Limit length
  end
end
```

### SQL Injection Prevention

**Parameterized Queries** (Ecto automatically handles this):
```elixir
# Safe - uses parameterized query
Repo.all(from u in User, where: u.email == ^email)

# Safe - uses Ecto query composition
User
|> where([u], u.email == ^email)
|> Repo.all()

# Unsafe - avoid raw SQL with interpolation
Repo.query("SELECT * FROM users WHERE email = '#{email}'") # DON'T DO THIS
```


### XSS Protection

**Content Security Policy**:
```elixir
defmodule ZenyWeb.SecurityHeaders do
  import Plug.Conn
  
  def init(opts), do: opts
  
  def call(conn, _opts) do
    conn
    |> put_resp_header("content-security-policy", csp_header())
    |> put_resp_header("x-content-type-options", "nosniff")
    |> put_resp_header("x-frame-options", "DENY")
    |> put_resp_header("x-xss-protection", "1; mode=block")
    |> put_resp_header("referrer-policy", "strict-origin-when-cross-origin")
  end
  
  defp csp_header do
    """
    default-src 'self';
    script-src 'self' 'unsafe-inline' 'unsafe-eval' https://cdn.jsdelivr.net;
    style-src 'self' 'unsafe-inline' https://fonts.googleapis.com;
    font-src 'self' https://fonts.gstatic.com;
    img-src 'self' data: https:;
    connect-src 'self' wss: https:;
    frame-ancestors 'none';
    base-uri 'self';
    form-action 'self';
    """
    |> String.replace("\n", " ")
    |> String.trim()
  end
end
```

**Frontend Sanitization** (React automatically escapes):
```typescript
// Safe - React escapes by default
<div>{userInput}</div>

// Unsafe - dangerouslySetInnerHTML
<div dangerouslySetInnerHTML={{__html: userInput}} /> // Avoid or sanitize first

// Safe with sanitization
import DOMPurify from 'dompurify';
<div dangerouslySetInnerHTML={{__html: DOMPurify.sanitize(userInput)}} />
```

### CSRF Protection

**Web Platform** (Next.js):
```typescript
// Use SameSite cookies for refresh tokens
export function setRefreshToken(token: string) {
  document.cookie = `refresh_token=${token}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=604800`;
}

// CSRF token in forms
import { getCsrfToken } from 'next-auth/react';

export async function getServerSideProps(context) {
  return {
    props: {
      csrfToken: await getCsrfToken(context)
    }
  };
}
```

**API CSRF Middleware**:
```elixir
# Not needed for GraphQL with token-based auth
# Mobile apps use Bearer tokens (not vulnerable to CSRF)
# Web platform uses SameSite cookies + CORS
```

### HTTPS and Transport Security

**Phoenix SSL Configuration**:
```elixir
config :zeny, ZenyWeb.Endpoint,
  https: [
    port: 443,
    cipher_suite: :strong,
    certfile: System.get_env("SSL_CERT_PATH"),
    keyfile: System.get_env("SSL_KEY_PATH"),
    versions: [:"tlsv1.2", :"tlsv1.3"]
  ],
  force_ssl: [rewrite_on: [:x_forwarded_proto]]
```

**HSTS Header**:
```elixir
put_resp_header(conn, "strict-transport-security", "max-age=31536000; includeSubDomains")
```


### Anti-Scraping Protection

**Honeypot Fields**:
```elixir
# Add hidden field to registration form
defmodule ZenyWeb.RegistrationForm do
  def render(assigns) do
    ~H"""
    <form>
      <!-- Visible fields -->
      <input type="email" name="email" />
      <input type="password" name="password" />
      
      <!-- Honeypot field (hidden with CSS) -->
      <input type="text" name="website" style="display:none" tabindex="-1" autocomplete="off" />
      
      <button type="submit">Register</button>
    </form>
    """
  end
end

# Reject if honeypot filled
def register(conn, %{"website" => website} = params) when website != "" do
  # Silently reject bot
  conn
  |> put_status(200)
  |> json(%{success: true})
end
```

**User-Agent Validation**:
```elixir
defmodule ZenyWeb.Plugs.BotDetection do
  def init(opts), do: opts
  
  def call(conn, _opts) do
    user_agent = get_req_header(conn, "user-agent") |> List.first() || ""
    
    if suspicious_user_agent?(user_agent) do
      conn
      |> send_resp(403, "Forbidden")
      |> halt()
    else
      conn
    end
  end
  
  defp suspicious_user_agent?(ua) do
    bot_patterns = [
      ~r/curl/i,
      ~r/wget/i,
      ~r/python-requests/i,
      ~r/scrapy/i
    ]
    
    Enum.any?(bot_patterns, &Regex.match?(&1, ua))
  end
end
```

### Audit Logging

**Audit Log Creation**:
```elixir
defmodule Zeny.Audit do
  def log(user_id, action, resource_type, resource_id, metadata \\ %{}) do
    %AuditLog{}
    |> AuditLog.changeset(%{
      user_id: user_id,
      action: action,
      resource_type: resource_type,
      resource_id: resource_id,
      metadata: metadata
    })
    |> Repo.insert()
  end
end

# Usage
Zeny.Audit.log(
  user.id,
  "user.role_changed",
  "user",
  target_user.id,
  %{old_role: "USER", new_role: "COMPANY_ADMIN", company_id: company.id}
)
```

**Audited Actions**:
- User registration, login, logout
- Password changes, resets
- Role assignments, changes
- Company creation, updates
- Event publication, archival
- Manager invitations, removals
- Account deletion requests
- Data export requests
- 2FA enable/disable


## File Storage

### S3-Compatible Storage Architecture

**Storage Configuration**:
```elixir
config :ex_aws,
  access_key_id: System.get_env("AWS_ACCESS_KEY_ID"),
  secret_access_key: System.get_env("AWS_SECRET_ACCESS_KEY"),
  region: System.get_env("AWS_REGION", "eu-west-1")

config :ex_aws, :s3,
  scheme: "https://",
  host: System.get_env("S3_HOST", "s3.amazonaws.com"),
  region: System.get_env("AWS_REGION", "eu-west-1")
```

**File Upload Flow**:
```elixir
defmodule Zeny.Storage do
  alias ExAws.S3
  
  @bucket System.get_env("S3_BUCKET", "zeny-uploads")
  
  def upload_avatar(user_id, file) do
    with {:ok, validated} <- validate_image(file),
         {:ok, processed} <- process_image(validated, :avatar),
         {:ok, url} <- upload_to_s3(user_id, "avatars", processed) do
      {:ok, url}
    end
  end
  
  defp validate_image(file) do
    cond do
      file.size > 5_000_000 -> {:error, "File too large"}
      file.content_type not in ["image/jpeg", "image/png", "image/webp"] -> {:error, "Invalid file type"}
      true -> {:ok, file}
    end
  end
  
  defp process_image(file, type) do
    # Enqueue image processing job
    %{
      file_path: file.path,
      type: type,
      user_id: file.user_id
    }
    |> Zeny.Workers.ImageProcessingWorker.new()
    |> Oban.insert()
    
    {:ok, file}
  end
  
  defp upload_to_s3(user_id, prefix, file) do
    key = "#{prefix}/#{user_id}/#{generate_filename(file)}"
    
    file.path
    |> S3.Upload.stream_file()
    |> S3.upload(@bucket, key, acl: :public_read)
    |> ExAws.request()
    |> case do
      {:ok, _} -> {:ok, cdn_url(key)}
      {:error, reason} -> {:error, reason}
    end
  end
  
  defp generate_filename(file) do
    ext = Path.extname(file.filename)
    "#{Ecto.UUID.generate()}#{ext}"
  end
  
  defp cdn_url(key) do
    cdn_host = System.get_env("CDN_HOST", "cdn.zeny.es")
    "https://#{cdn_host}/#{key}"
  end
end
```


### Image Processing Pipeline

**Image Processing Worker**:
```elixir
defmodule Zeny.Workers.ImageProcessingWorker do
  use Oban.Worker, queue: :images, max_attempts: 3
  
  @impl Oban.Worker
  def perform(%Oban.Job{args: %{"file_path" => path, "type" => type}}) do
    with {:ok, image} <- Mogrify.open(path),
         {:ok, processed} <- process_by_type(image, type),
         {:ok, _} <- generate_variants(processed, type) do
      :ok
    end
  end
  
  defp process_by_type(image, "avatar") do
    image
    |> Mogrify.resize_to_fill("400x400")
    |> Mogrify.format("webp")
    |> Mogrify.quality("85")
    |> strip_metadata()
    |> Mogrify.save()
  end
  
  defp process_by_type(image, "logo") do
    image
    |> Mogrify.resize_to_limit("800x800")
    |> Mogrify.format("webp")
    |> Mogrify.quality("90")
    |> strip_metadata()
    |> Mogrify.save()
  end
  
  defp generate_variants(image, type) do
    sizes = variant_sizes(type)
    
    Enum.each(sizes, fn {name, dimensions} ->
      image
      |> Mogrify.resize_to_fill(dimensions)
      |> Mogrify.save(path: variant_path(image, name))
    end)
    
    {:ok, image}
  end
  
  defp variant_sizes("avatar"), do: [
    {"thumbnail", "100x100"},
    {"small", "200x200"},
    {"medium", "400x400"}
  ]
  
  defp variant_sizes("logo"), do: [
    {"small", "200x200"},
    {"medium", "400x400"},
    {"large", "800x800"}
  ]
  
  defp strip_metadata(image) do
    Mogrify.custom(image, "strip")
  end
end
```

**CDN Integration**:
- CloudFront or Cloudflare for content delivery
- Cache-Control headers: `public, max-age=31536000, immutable`
- Automatic image optimization at edge
- WebP format with JPEG fallback


## Search Infrastructure

### Meilisearch Integration

**Index Configuration**:
```elixir
defmodule Zeny.Search do
  @index_name "events"
  
  def configure_index do
    Meilisearch.Index.update_settings(@index_name, %{
      searchableAttributes: ["title", "description", "category", "tags"],
      filterableAttributes: ["category", "visibility", "company_id", "start_date"],
      sortableAttributes: ["start_date", "created_at"],
      rankingRules: [
        "words",
        "typo",
        "proximity",
        "attribute",
        "sort",
        "exactness"
      ],
      stopWords: ["the", "a", "an"],
      synonyms: %{
        "concert" => ["show", "gig", "performance"],
        "festival" => ["fest", "event"]
      }
    })
  end
  
  def index_event(event) do
    document = %{
      id: event.id,
      title: event.title,
      description: event.description,
      category: event.category,
      tags: event.tags,
      visibility: event.visibility,
      company_id: event.company_id,
      start_date: DateTime.to_unix(event.start_date),
      created_at: DateTime.to_unix(event.created_at)
    }
    
    Meilisearch.Document.add_or_replace(@index_name, document)
  end
  
  def remove_event(event_id) do
    Meilisearch.Document.delete(@index_name, event_id)
  end
  
  def search(query, filters \\ %{}) do
    search_params = %{
      q: query,
      filter: build_filters(filters),
      limit: filters[:limit] || 20,
      offset: filters[:offset] || 0
    }
    
    case Meilisearch.Search.search(@index_name, query, search_params) do
      {:ok, results} -> {:ok, results}
      {:error, reason} -> {:error, reason}
    end
  end
  
  defp build_filters(filters) do
    filters
    |> Enum.map(fn
      {:category, cat} -> "category = '#{cat}'"
      {:visibility, vis} -> "visibility = '#{vis}'"
      {:start_date_from, date} -> "start_date >= #{DateTime.to_unix(date)}"
      {:start_date_to, date} -> "start_date <= #{DateTime.to_unix(date)}"
      _ -> nil
    end)
    |> Enum.reject(&is_nil/1)
    |> Enum.join(" AND ")
  end
end
```

**Sync Strategy**:
- Index events on publish
- Remove from index on archive
- Full reindex on startup (async)
- Incremental updates via database triggers or PubSub


## Monitoring & Observability

### Health Check Endpoints

**Health Check Implementation**:
```elixir
defmodule ZenyWeb.HealthController do
  use ZenyWeb, :controller
  
  def health(conn, _params) do
    checks = %{
      database: check_database(),
      redis: check_redis(),
      search: check_search(),
      storage: check_storage()
    }
    
    all_healthy = Enum.all?(checks, fn {_key, status} -> status == :ok end)
    status_code = if all_healthy, do: 200, else: 503
    
    conn
    |> put_status(status_code)
    |> json(%{
      status: if(all_healthy, do: "healthy", else: "unhealthy"),
      checks: checks,
      timestamp: DateTime.utc_now()
    })
  end
  
  defp check_database do
    case Ecto.Adapters.SQL.query(Zeny.Repo, "SELECT 1", []) do
      {:ok, _} -> :ok
      {:error, _} -> :error
    end
  end
  
  defp check_redis do
    case Redix.command(:redix, ["PING"]) do
      {:ok, "PONG"} -> :ok
      _ -> :error
    end
  end
  
  defp check_search do
    case Meilisearch.Health.get() do
      {:ok, %{"status" => "available"}} -> :ok
      _ -> :error
    end
  end
  
  defp check_storage do
    # Simple check - verify S3 credentials are configured
    if System.get_env("AWS_ACCESS_KEY_ID"), do: :ok, else: :error
  end
end
```

### Metrics Collection

**Prometheus Metrics**:
```elixir
defmodule Zeny.Metrics do
  use Prometheus.Metric
  
  def setup do
    Counter.declare(
      name: :http_requests_total,
      help: "Total HTTP requests",
      labels: [:method, :path, :status]
    )
    
    Histogram.declare(
      name: :http_request_duration_milliseconds,
      help: "HTTP request duration",
      labels: [:method, :path],
      buckets: [10, 50, 100, 250, 500, 1000, 2500, 5000]
    )
    
    Gauge.declare(
      name: :active_connections,
      help: "Number of active connections"
    )
    
    Counter.declare(
      name: :graphql_errors_total,
      help: "Total GraphQL errors",
      labels: [:error_code]
    )
  end
  
  def track_request(method, path, status, duration) do
    Counter.inc(name: :http_requests_total, labels: [method, path, status])
    Histogram.observe([name: :http_request_duration_milliseconds, labels: [method, path]], duration)
  end
end
```

**Telemetry Integration**:
```elixir
defmodule Zeny.Telemetry do
  def setup do
    :telemetry.attach_many(
      "zeny-telemetry",
      [
        [:phoenix, :endpoint, :stop],
        [:zeny, :repo, :query],
        [:oban, :job, :stop]
      ],
      &handle_event/4,
      nil
    )
  end
  
  def handle_event([:phoenix, :endpoint, :stop], measurements, metadata, _config) do
    duration = System.convert_time_unit(measurements.duration, :native, :millisecond)
    Zeny.Metrics.track_request(
      metadata.conn.method,
      metadata.conn.request_path,
      metadata.conn.status,
      duration
    )
  end
  
  def handle_event([:zeny, :repo, :query], measurements, metadata, _config) do
    # Log slow queries
    duration = System.convert_time_unit(measurements.query_time, :native, :millisecond)
    if duration > 1000 do
      Logger.warn("Slow query detected: #{inspect(metadata.query)} (#{duration}ms)")
    end
  end
end
```


### Logging Architecture

**Structured Logging**:
```elixir
config :logger, :console,
  format: {Zeny.Logger.Formatter, :format},
  metadata: [:request_id, :user_id, :company_id]

defmodule Zeny.Logger.Formatter do
  def format(level, message, timestamp, metadata) do
    %{
      timestamp: format_timestamp(timestamp),
      level: level,
      message: message,
      request_id: Keyword.get(metadata, :request_id),
      user_id: Keyword.get(metadata, :user_id),
      company_id: Keyword.get(metadata, :company_id)
    }
    |> Jason.encode!()
    |> Kernel.<>("\n")
  end
end
```

**Request ID Tracking**:
```elixir
defmodule ZenyWeb.Plugs.RequestId do
  def init(opts), do: opts
  
  def call(conn, _opts) do
    request_id = get_request_id(conn)
    Logger.metadata(request_id: request_id)
    
    conn
    |> put_resp_header("x-request-id", request_id)
    |> assign(:request_id, request_id)
  end
  
  defp get_request_id(conn) do
    case get_req_header(conn, "x-request-id") do
      [id] -> id
      _ -> Ecto.UUID.generate()
    end
  end
end
```

**Error Tracking Integration**:
```elixir
# Sentry integration
config :sentry,
  dsn: System.get_env("SENTRY_DSN"),
  environment_name: System.get_env("ENVIRONMENT", "development"),
  enable_source_code_context: true,
  root_source_code_path: File.cwd!(),
  tags: %{
    env: System.get_env("ENVIRONMENT", "development")
  },
  included_environments: ["staging", "production"]
```


## Development Infrastructure

### Docker Compose Setup

**docker-compose.yml**:
```yaml
version: '3.8'

services:
  postgres:
    image: postgres:15-alpine
    environment:
      POSTGRES_USER: zeny
      POSTGRES_PASSWORD: zeny_dev
      POSTGRES_DB: zeny_dev
    ports:
      - "5432:5432"
    volumes:
      - postgres_data:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U zeny"]
      interval: 10s
      timeout: 5s
      retries: 5

  redis:
    image: redis:7-alpine
    ports:
      - "6379:6379"
    volumes:
      - redis_data:/data
    healthcheck:
      test: ["CMD", "redis-cli", "ping"]
      interval: 10s
      timeout: 5s
      retries: 5

  meilisearch:
    image: getmeili/meilisearch:v1.5
    environment:
      MEILI_MASTER_KEY: dev_master_key
      MEILI_ENV: development
    ports:
      - "7700:7700"
    volumes:
      - meilisearch_data:/meili_data

  mailhog:
    image: mailhog/mailhog:latest
    ports:
      - "1025:1025"  # SMTP
      - "8025:8025"  # Web UI

  api:
    build:
      context: ./apps/api
      dockerfile: Dockerfile.dev
    depends_on:
      postgres:
        condition: service_healthy
      redis:
        condition: service_healthy
    environment:
      DATABASE_URL: postgres://zeny:zeny_dev@postgres:5432/zeny_dev
      REDIS_URL: redis://redis:6379
      MEILISEARCH_URL: http://meilisearch:7700
      MEILISEARCH_KEY: dev_master_key
      SECRET_KEY_BASE: dev_secret_key_base_change_in_production
      SMTP_HOST: mailhog
      SMTP_PORT: 1025
    ports:
      - "4000:4000"
    volumes:
      - ./apps/api:/app
      - api_deps:/app/deps
      - api_build:/app/_build
    command: mix phx.server

volumes:
  postgres_data:
  redis_data:
  meilisearch_data:
  api_deps:
  api_build:
```

### Environment Configuration

**.env.example** (API):
```bash
# Database
DATABASE_URL=postgres://zeny:zeny_dev@localhost:5432/zeny_dev

# Redis
REDIS_URL=redis://localhost:6379

# Search
MEILISEARCH_URL=http://localhost:7700
MEILISEARCH_KEY=dev_master_key

# JWT
JWT_SECRET_KEY=change_this_in_production
JWT_ISSUER=zeny-api
JWT_AUDIENCE=zeny-clients

# OAuth
GOOGLE_CLIENT_ID=your_google_client_id
GOOGLE_CLIENT_SECRET=your_google_client_secret
APPLE_CLIENT_ID=your_apple_client_id
APPLE_TEAM_ID=your_apple_team_id
APPLE_KEY_ID=your_apple_key_id
APPLE_PRIVATE_KEY=your_apple_private_key

# Email
SMTP_HOST=localhost
SMTP_PORT=1025
SMTP_USERNAME=
SMTP_PASSWORD=
FROM_EMAIL=noreply@zeny.es

# SMS
TWILIO_ACCOUNT_SID=your_twilio_account_sid
TWILIO_AUTH_TOKEN=your_twilio_auth_token
TWILIO_PHONE_NUMBER=+1234567890

# Storage
AWS_ACCESS_KEY_ID=your_aws_access_key
AWS_SECRET_ACCESS_KEY=your_aws_secret_key
AWS_REGION=eu-west-1
S3_BUCKET=zeny-uploads
CDN_HOST=cdn.zeny.es

# Payment Providers
STRIPE_SECRET_KEY=sk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...
REDSYS_MERCHANT_CODE=your_merchant_code
REDSYS_SECRET_KEY=your_secret_key
PAYPAL_CLIENT_ID=your_paypal_client_id
PAYPAL_CLIENT_SECRET=your_paypal_client_secret

# Monitoring
SENTRY_DSN=your_sentry_dsn
ENVIRONMENT=development
```


### Database Seeding

**priv/repo/seeds.exs**:
```elixir
alias Zeny.{Repo, Accounts, Companies, Events, Venues}

# Clear existing data in development
if Mix.env() == :dev do
  Repo.delete_all(Events.Event)
  Repo.delete_all(Venues.Venue)
  Repo.delete_all(Companies.UserCompanyRole)
  Repo.delete_all(Companies.Company)
  Repo.delete_all(Accounts.User)
end

# Create users
{:ok, superadmin} = Accounts.register_user(%{
  email: "admin@zeny.es",
  username: "admin",
  password: "Admin123!",
  global_role: "SUPERADMIN"
})

{:ok, support} = Accounts.register_user(%{
  email: "support@zeny.es",
  username: "support",
  password: "Support123!",
  global_role: "SUPPORT"
})

{:ok, user1} = Accounts.register_user(%{
  email: "user1@example.com",
  username: "user1",
  password: "User123!"
})

{:ok, user2} = Accounts.register_user(%{
  email: "user2@example.com",
  username: "user2",
  password: "User123!"
})

# Create companies
{:ok, company1} = Companies.create_company(user1, %{
  name: "EventCo Madrid",
  description: "Premier event organizer in Madrid",
  contact_email: "contact@eventco.es",
  website: "https://eventco.es"
})

{:ok, company2} = Companies.create_company(user2, %{
  name: "Barcelona Live",
  description: "Live music and entertainment",
  contact_email: "info@barcelonalive.es",
  website: "https://barcelonalive.es"
})

# Create venues
{:ok, venue1} = Venues.create_venue(company1.id, %{
  name: "WiZink Center",
  address: "Av. Felipe II, s/n, 28009 Madrid",
  capacity: 17000,
  layout_type: "seated",
  latitude: 40.4227,
  longitude: -3.6707
})

{:ok, venue2} = Venues.create_venue(company2.id, %{
  name: "Palau Sant Jordi",
  address: "Passeig Olímpic, 5-7, 08038 Barcelona",
  capacity: 17000,
  layout_type: "mixed",
  latitude: 41.3644,
  longitude: 2.1530
})

# Create events
{:ok, event1} = Events.create_event(company1.id, %{
  venue_id: venue1.id,
  title: "Summer Music Festival 2024",
  description: "The biggest music festival of the summer",
  category: "music",
  tags: ["festival", "outdoor", "summer"],
  start_date: ~U[2024-07-15 18:00:00Z],
  end_date: ~U[2024-07-15 23:59:00Z],
  visibility: "published"
})

{:ok, event2} = Events.create_event(company2.id, %{
  venue_id: venue2.id,
  title: "Tech Conference 2024",
  description: "Annual technology conference",
  category: "conference",
  tags: ["tech", "networking", "innovation"],
  start_date: ~U[2024-09-20 09:00:00Z],
  end_date: ~U[2024-09-22 18:00:00Z],
  visibility: "published"
})

{:ok, _event3} = Events.create_event(company1.id, %{
  venue_id: venue1.id,
  title: "Draft Event - Not Published",
  description: "This event is still in draft",
  category: "sports",
  tags: ["draft"],
  start_date: ~U[2024-12-01 19:00:00Z],
  end_date: ~U[2024-12-01 22:00:00Z],
  visibility: "draft"
})

IO.puts("Seeding completed!")
IO.puts("Superadmin: admin@zeny.es / Admin123!")
IO.puts("Support: support@zeny.es / Support123!")
IO.puts("User 1: user1@example.com / User123!")
IO.puts("User 2: user2@example.com / User123!")
```


## Frontend Architecture

### Next.js Web Platform Structure

**App Router Organization**:
```
apps/web/
├── app/
│   ├── (auth)/
│   │   ├── login/
│   │   │   └── page.tsx
│   │   ├── register/
│   │   │   └── page.tsx
│   │   ├── forgot-password/
│   │   │   └── page.tsx
│   │   └── layout.tsx
│   ├── (dashboard)/
│   │   ├── profile/
│   │   │   └── page.tsx
│   │   ├── companies/
│   │   │   ├── [id]/
│   │   │   │   ├── page.tsx
│   │   │   │   ├── events/
│   │   │   │   └── settings/
│   │   │   └── page.tsx
│   │   ├── events/
│   │   │   ├── [id]/
│   │   │   │   └── page.tsx
│   │   │   └── page.tsx
│   │   └── layout.tsx
│   ├── (public)/
│   │   ├── events/
│   │   │   ├── [id]/
│   │   │   │   └── page.tsx
│   │   │   └── page.tsx
│   │   ├── about/
│   │   │   └── page.tsx
│   │   └── layout.tsx
│   ├── api/
│   │   └── auth/
│   │       └── [...nextauth]/
│   │           └── route.ts
│   ├── layout.tsx
│   └── page.tsx
├── components/
│   ├── auth/
│   ├── events/
│   ├── companies/
│   └── ui/
├── lib/
│   ├── apollo-client.ts
│   ├── auth.ts
│   └── utils.ts
└── package.json
```

**Apollo Client Setup**:
```typescript
// lib/apollo-client.ts
import { ApolloClient, InMemoryCache, createHttpLink, from } from '@apollo/client';
import { setContext } from '@apollo/client/link/context';
import { onError } from '@apollo/client/link/error';

const httpLink = createHttpLink({
  uri: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/graphql',
});

const authLink = setContext((_, { headers }) => {
  const token = localStorage.getItem('accessToken');
  return {
    headers: {
      ...headers,
      authorization: token ? `Bearer ${token}` : '',
    }
  };
});

const errorLink = onError(({ graphQLErrors, networkError, operation, forward }) => {
  if (graphQLErrors) {
    for (const err of graphQLErrors) {
      if (err.extensions?.code === 'UNAUTHENTICATED') {
        // Try to refresh token
        return refreshToken().then(newToken => {
          if (newToken) {
            operation.setContext({
              headers: {
                ...operation.getContext().headers,
                authorization: `Bearer ${newToken}`,
              },
            });
            return forward(operation);
          }
        });
      }
    }
  }
  
  if (networkError) {
    console.error(`[Network error]: ${networkError}`);
  }
});

export const apolloClient = new ApolloClient({
  link: from([errorLink, authLink, httpLink]),
  cache: new InMemoryCache(),
});

async function refreshToken(): Promise<string | null> {
  try {
    const refreshToken = localStorage.getItem('refreshToken');
    if (!refreshToken) return null;
    
    const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/graphql`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        query: `
          mutation RefreshToken($refreshToken: String!) {
            refreshToken(refreshToken: $refreshToken) {
              accessToken
              refreshToken
            }
          }
        `,
        variables: { refreshToken }
      })
    });
    
    const { data } = await response.json();
    if (data?.refreshToken) {
      localStorage.setItem('accessToken', data.refreshToken.accessToken);
      localStorage.setItem('refreshToken', data.refreshToken.refreshToken);
      return data.refreshToken.accessToken;
    }
    
    return null;
  } catch (error) {
    console.error('Token refresh failed:', error);
    return null;
  }
}
```


**State Management with Zustand**:
```typescript
// lib/stores/auth-store.ts
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface User {
  id: string;
  email: string;
  username: string;
  avatarUrl?: string;
  globalRole: string;
}

interface AuthState {
  user: User | null;
  accessToken: string | null;
  refreshToken: string | null;
  setAuth: (user: User, accessToken: string, refreshToken: string) => void;
  clearAuth: () => void;
  updateUser: (user: Partial<User>) => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      accessToken: null,
      refreshToken: null,
      setAuth: (user, accessToken, refreshToken) =>
        set({ user, accessToken, refreshToken }),
      clearAuth: () =>
        set({ user: null, accessToken: null, refreshToken: null }),
      updateUser: (updates) =>
        set((state) => ({
          user: state.user ? { ...state.user, ...updates } : null,
        })),
    }),
    {
      name: 'auth-storage',
      partialize: (state) => ({
        user: state.user,
        refreshToken: state.refreshToken,
      }),
    }
  )
);
```

### Mobile App Architecture (Expo)

**Expo Router Structure**:
```
apps/consumer-app/
├── app/
│   ├── (auth)/
│   │   ├── login.tsx
│   │   ├── register.tsx
│   │   └── _layout.tsx
│   ├── (tabs)/
│   │   ├── index.tsx          # Home/Events
│   │   ├── search.tsx
│   │   ├── tickets.tsx
│   │   ├── profile.tsx
│   │   └── _layout.tsx
│   ├── events/
│   │   └── [id].tsx
│   ├── _layout.tsx
│   └── +not-found.tsx
├── components/
│   ├── EventCard.tsx
│   ├── TicketCard.tsx
│   └── ui/
├── lib/
│   ├── apollo-client.ts
│   ├── auth.ts
│   └── secure-storage.ts
├── app.json
└── package.json
```

**Secure Token Storage**:
```typescript
// lib/secure-storage.ts
import * as SecureStore from 'expo-secure-store';

export const secureStorage = {
  async setAccessToken(token: string) {
    await SecureStore.setItemAsync('accessToken', token);
  },
  
  async getAccessToken(): Promise<string | null> {
    return await SecureStore.getItemAsync('accessToken');
  },
  
  async setRefreshToken(token: string) {
    await SecureStore.setItemAsync('refreshToken', token);
  },
  
  async getRefreshToken(): Promise<string | null> {
    return await SecureStore.getItemAsync('refreshToken');
  },
  
  async clearTokens() {
    await SecureStore.deleteItemAsync('accessToken');
    await SecureStore.deleteItemAsync('refreshToken');
  },
};
```

**Apollo Client for Mobile**:
```typescript
// lib/apollo-client.ts
import { ApolloClient, InMemoryCache, createHttpLink, from } from '@apollo/client';
import { setContext } from '@apollo/client/link/context';
import { secureStorage } from './secure-storage';

const httpLink = createHttpLink({
  uri: 'https://api.zeny.es/graphql',
});

const authLink = setContext(async (_, { headers }) => {
  const token = await secureStorage.getAccessToken();
  return {
    headers: {
      ...headers,
      authorization: token ? `Bearer ${token}` : '',
    }
  };
});

export const apolloClient = new ApolloClient({
  link: from([authLink, httpLink]),
  cache: new InMemoryCache(),
});
```


## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system-essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property Reflection

After analyzing all 75 requirements, I identified testable properties and eliminated redundancy:

**Redundancies Eliminated**:
- Properties 7.6 and 7.7 (authorization checks) - combined into single comprehensive property
- Properties 67.2 and 67.3 (idempotency) - same behavior, combined
- Properties 1.3 and 1.4 (uniqueness constraints) - combined into single uniqueness property
- Properties 18.1 and 18.2 (token validation) - combined into token validity property

**Properties Organized by Domain**:
1. Authentication & Authorization (Properties 1-10)
2. Token Management (Properties 11-15)
3. Data Validation (Properties 16-22)
4. Multi-tenancy & RBAC (Properties 23-27)
5. Event Management (Properties 28-31)
6. File Upload & Storage (Properties 32-35)
7. Audit & Compliance (Properties 36-38)
8. System Behavior (Properties 39-42)


### Authentication & Authorization Properties

### Property 1: Registration creates account with tokens

*For any* valid registration data (unique email, unique username, password ≥8 characters), submitting registration should create a user account and return both an Access_Token and Refresh_Token.

**Validates: Requirements 1.1, 1.7**

### Property 2: Password hashing uses bcrypt

*For any* user registration or password change, the stored password_hash should be a valid bcrypt hash with cost factor ≥12.

**Validates: Requirements 1.2**

### Property 3: Uniqueness constraints are enforced

*For any* existing email or username, attempting to register with the same email or username should return a validation error indicating the field is taken.

**Validates: Requirements 1.3, 1.4**

### Property 4: Invalid input is rejected

*For any* invalid email format, password shorter than 8 characters, or other validation rule violation, the API should return a validation error with field-level details.

**Validates: Requirements 1.5, 1.6, 61.5, 61.6**

### Property 5: Valid credentials authenticate successfully

*For any* registered user with correct email and password, authentication should return an Access_Token and Refresh_Token pair.

**Validates: Requirements 2.1**

### Property 6: Invalid credentials are rejected

*For any* non-existent email or incorrect password, authentication should return an authentication error without revealing which field is invalid.

**Validates: Requirements 2.2**

### Property 7: 2FA is required when enabled

*For any* user with 2FA enabled, authentication without a valid TOTP code should fail, and authentication with a valid TOTP code should succeed.

**Validates: Requirements 5.3**

### Property 8: Token expiration is enforced

*For any* Access_Token, the exp claim should be 15 minutes from issuance, and for any Refresh_Token, the expires_at should be 7 days from issuance.

**Validates: Requirements 2.5, 2.6**

### Property 9: Tokens use RS256 signing

*For any* issued Access_Token, the JWT header should specify RS256 algorithm and the signature should be verifiable with the public key.

**Validates: Requirements 2.7**

### Property 10: Authorization checks are enforced

*For any* protected operation requiring a specific role or permission, users without that role/permission should receive an authorization error, and users with the role/permission should be allowed to proceed.

**Validates: Requirements 7.6, 7.7**


### Token Management Properties

### Property 11: Token refresh round-trip

*For any* valid Refresh_Token, submitting it to the refresh endpoint should return a new Access_Token and Refresh_Token pair, and the old Refresh_Token should become invalid.

**Validates: Requirements 3.1, 3.4**

### Property 12: Expired tokens are rejected

*For any* expired Refresh_Token or Access_Token, attempting to use it should return an authentication error.

**Validates: Requirements 3.2, 18.2**

### Property 13: Password reset invalidates sessions

*For any* user who successfully resets their password, all existing Refresh_Tokens for that user should become invalid.

**Validates: Requirements 4.5**

### Property 14: Session revocation invalidates tokens

*For any* session that is revoked by the user, the associated Refresh_Token should become invalid and subsequent API requests with that token should fail.

**Validates: Requirements 37.4**

### Property 15: Time-limited tokens expire correctly

*For any* password reset token (1 hour TTL), invitation token (7 days TTL), or phone verification code (10 minutes TTL), attempting to use the token after expiration should return an error.

**Validates: Requirements 4.2, 6.2, 11.2**

### Data Validation Properties

### Property 16: Email format validation

*For any* string that doesn't match RFC 5322 email format, submitting it as an email should return a validation error.

**Validates: Requirements 61.5**

### Property 17: Phone format validation

*For any* string that doesn't match E.164 phone format, submitting it as a phone number should return a validation error.

**Validates: Requirements 61.6**

### Property 18: File type validation

*For any* uploaded file, if the file type is not in the allowed list (JPEG, PNG, WebP for avatars; JPEG, PNG, WebP, SVG for logos), the upload should be rejected.

**Validates: Requirements 8.3, 42.2**

### Property 19: File size validation

*For any* uploaded file exceeding the size limit (5MB for avatars, 10MB for logos), the upload should be rejected.

**Validates: Requirements 8.3, 42.3**

### Property 20: Request body size limit

*For any* API request with body size exceeding 10MB, the request should be rejected with appropriate error.

**Validates: Requirements 69.3**

### Property 21: MIME type validation

*For any* uploaded file where the actual content doesn't match the declared MIME type, the upload should be rejected.

**Validates: Requirements 69.6**

### Property 22: Date range validation

*For any* event where start_date is after end_date, creating or updating the event should return a validation error.

**Validates: Requirements 12.3**


### Multi-tenancy & RBAC Properties

### Property 23: Company creation assigns admin role

*For any* user who creates a company, the system should create a user_company_role record assigning that user as COMPANY_ADMIN for the new company.

**Validates: Requirements 10.1**

### Property 24: Invitation acceptance creates role assignment

*For any* valid invitation token that is accepted, the system should create a user_company_role record linking the user to the company with the specified role.

**Validates: Requirements 11.3**

### Property 25: Username uniqueness on update

*For any* username update, if the new username already exists, the update should be rejected; if the username is unique, the update should succeed.

**Validates: Requirements 8.1**

### Property 26: Phone verification state transition

*For any* valid OTP code submitted for a phone number, the phone_verified field should be set to true.

**Validates: Requirements 6.3**

### Property 27: Venue capacity validation

*For any* venue with a specified capacity, the capacity value should be a positive integer, and non-positive values should be rejected.

**Validates: Requirements 14.3**

### Event Management Properties

### Property 28: Draft events are hidden from public

*For any* event with visibility set to "draft", querying public event listings should not return that event.

**Validates: Requirements 13.2**

### Property 29: Published events are discoverable

*For any* event with visibility set to "published", querying public event listings should include that event in results.

**Validates: Requirements 13.3, 15.1**

### Property 30: Event visibility transitions

*For any* event, transitioning from draft to published should make it appear in public listings, and transitioning to archived should remove it from public listings.

**Validates: Requirements 13.3, 13.4**

### Property 31: GraphQL query depth limit

*For any* GraphQL query with nesting depth exceeding 10 levels, the query should be rejected with an error.

**Validates: Requirements 16.2**

### File Upload & Storage Properties

### Property 32: Image processing generates variants

*For any* successfully uploaded image, the system should generate all required size variants (thumbnail, small, medium for avatars; small, medium, large for logos).

**Validates: Requirements 64.1**

### Property 33: Image aspect ratio preservation

*For any* image that is resized, the aspect ratio of the resized image should match the original image's aspect ratio within acceptable tolerance.

**Validates: Requirements 64.4**

### Property 34: Sanitization removes malicious input

*For any* user input containing control characters, null bytes, or other suspicious patterns, the sanitized output should have these characters removed or escaped.

**Validates: Requirements 22.4**

### Property 35: Language code validation

*For any* language preference, only ISO 639-1 codes (ES, EN) should be accepted, and invalid codes should be rejected.

**Validates: Requirements 29.4**


### Audit & Compliance Properties

### Property 36: Audit logs contain required fields

*For any* audited action, the created audit log entry should contain all required fields: user_id, action, resource_type, resource_id, timestamp, and metadata.

**Validates: Requirements 27.2**

### Property 37: Audit logs are immutable

*For any* audit log entry, attempting to update or delete it should fail, ensuring immutability.

**Validates: Requirements 27.4**

### Property 38: Timestamps are stored in UTC

*For any* timestamp stored in the database, the timezone should be UTC.

**Validates: Requirements 63.1**

### System Behavior Properties

### Property 39: Rate limiting enforces limits

*For any* IP address or user making requests, exceeding the rate limit (100/min for unauthenticated, 1000/min for authenticated) should result in HTTP 429 response.

**Validates: Requirements 17.1**

### Property 40: Cache invalidation on update

*For any* data update operation, the relevant cache entries should be invalidated, and subsequent reads should return the updated data, not stale cached data.

**Validates: Requirements 57.5**

### Property 41: Idempotency key deduplication

*For any* request with an idempotency key, if a previous request with the same key exists within 24 hours, the cached response should be returned instead of processing the request again.

**Validates: Requirements 67.2, 67.3**

### Property 42: Referential integrity enforcement

*For any* foreign key relationship, attempting to delete a referenced record should either fail (if no cascade) or cascade delete dependent records, maintaining referential integrity.

**Validates: Requirements 21.9**

## Error Handling

### Error Response Structure

All API errors follow a consistent structure:

```json
{
  "errors": [
    {
      "message": "Human-readable error message",
      "extensions": {
        "code": "ERROR_CODE",
        "field": "fieldName",
        "details": {
          "fieldName": ["specific error message"]
        }
      }
    }
  ]
}
```

### Error Codes

| Code | Description | HTTP Status |
|------|-------------|-------------|
| AUTHENTICATION_FAILED | Invalid credentials or token | 401 |
| AUTHORIZATION_FAILED | Insufficient permissions | 403 |
| VALIDATION_ERROR | Input validation failed | 400 |
| NOT_FOUND | Resource not found | 404 |
| RATE_LIMITED | Rate limit exceeded | 429 |
| INTERNAL_ERROR | Server error | 500 |
| CONFLICT | Resource conflict (e.g., duplicate) | 409 |
| EXPIRED_TOKEN | Token has expired | 401 |
| INVALID_TOKEN | Token is malformed or invalid | 401 |


### Error Handling Strategies

**Validation Errors**: Return detailed field-level errors with specific messages for each invalid field.

**Authentication Errors**: Return generic messages to avoid revealing whether email exists or password is incorrect.

**Authorization Errors**: Return clear message indicating insufficient permissions without revealing system structure.

**Rate Limit Errors**: Include Retry-After header indicating when client can retry.

**Internal Errors**: Log full error details server-side, return generic message to client, report to error tracking service.

**Database Errors**: Catch constraint violations and return user-friendly messages (e.g., "Email already taken" instead of "unique_constraint_violation").

### Graceful Degradation

**Redis Unavailable**: API continues operating without caching, falling back to direct database queries.

**Search Service Unavailable**: API falls back to database queries with LIKE/ILIKE for text search.

**Email Service Unavailable**: Queue emails in Oban for retry when service recovers.

**File Storage Unavailable**: Return appropriate error to user, log incident for investigation.

## Testing Strategy

### Dual Testing Approach

The testing strategy employs both unit tests and property-based tests as complementary approaches:

**Unit Tests**: Focus on specific examples, edge cases, error conditions, and integration points between components. Unit tests verify concrete scenarios and are easier to debug when they fail.

**Property-Based Tests**: Focus on universal properties that should hold across all inputs. Property tests use randomized input generation to discover edge cases and verify correctness properties at scale.

Together, these approaches provide comprehensive coverage: unit tests catch concrete bugs in specific scenarios, while property tests verify general correctness across the input space.

### Property-Based Testing Configuration

**Library Selection**: Use StreamData for Elixir property-based testing, which integrates with ExUnit.

**Test Iterations**: Configure each property test to run minimum 100 iterations to ensure adequate input coverage through randomization.

**Property Test Tagging**: Each property-based test must include a comment referencing its design document property:

```elixir
# Feature: core-platform-foundation, Property 1: Registration creates account with tokens
property "registration with valid data creates account and returns tokens" do
  check all email <- valid_email(),
            username <- valid_username(),
            password <- valid_password() do
    # Test implementation
  end
end
```


### Test Organization

**Backend Tests** (Elixir/ExUnit):

```
apps/api/test/
├── zeny/
│   ├── accounts_test.exs           # Unit tests for user management
│   ├── accounts_property_test.exs  # Property tests for user management
│   ├── auth_test.exs               # Unit tests for authentication
│   ├── auth_property_test.exs      # Property tests for authentication
│   ├── companies_test.exs
│   ├── companies_property_test.exs
│   ├── events_test.exs
│   ├── events_property_test.exs
│   └── ...
├── zeny_web/
│   ├── schema_test.exs             # GraphQL schema tests
│   ├── resolvers/
│   │   ├── user_resolver_test.exs
│   │   ├── event_resolver_test.exs
│   │   └── ...
│   └── controllers/
│       └── webhook_controller_test.exs
├── support/
│   ├── factory.ex                  # Test data factories
│   ├── generators.ex               # StreamData generators
│   └── conn_case.ex
└── test_helper.exs
```

**Frontend Tests** (Jest + React Testing Library):

```
apps/web/__tests__/
├── components/
│   ├── auth/
│   │   ├── LoginForm.test.tsx
│   │   └── RegisterForm.test.tsx
│   ├── events/
│   │   └── EventCard.test.tsx
│   └── ...
├── lib/
│   ├── apollo-client.test.ts
│   └── utils.test.ts
└── integration/
    ├── auth-flow.test.tsx
    └── event-creation.test.tsx
```

**E2E Tests** (Playwright):

```
e2e/
├── auth.spec.ts
├── event-management.spec.ts
├── company-management.spec.ts
└── user-profile.spec.ts
```

### Example Property Test Implementation

```elixir
defmodule Zeny.AccountsPropertyTest do
  use Zeny.DataCase
  use ExUnitProperties
  
  alias Zeny.Accounts
  
  # Feature: core-platform-foundation, Property 1: Registration creates account with tokens
  property "registration with valid data creates account and returns tokens" do
    check all email <- valid_email(),
              username <- valid_username(),
              password <- valid_password(),
              max_runs: 100 do
      
      attrs = %{
        email: email,
        username: username,
        password: password
      }
      
      assert {:ok, %{user: user, access_token: access_token, refresh_token: refresh_token}} =
               Accounts.register_user(attrs)
      
      assert user.email == email
      assert user.username == username
      assert is_binary(access_token)
      assert is_binary(refresh_token)
      
      # Verify password is hashed
      assert user.password_hash != password
      assert String.starts_with?(user.password_hash, "$2b$")
    end
  end
  
  # Feature: core-platform-foundation, Property 3: Uniqueness constraints are enforced
  property "duplicate email or username is rejected" do
    check all email <- valid_email(),
              username <- valid_username(),
              password <- valid_password(),
              max_runs: 100 do
      
      # Create first user
      {:ok, _} = Accounts.register_user(%{
        email: email,
        username: username,
        password: password
      })
      
      # Attempt duplicate email
      assert {:error, changeset} = Accounts.register_user(%{
        email: email,
        username: "different_#{username}",
        password: password
      })
      assert "has already been taken" in errors_on(changeset).email
      
      # Attempt duplicate username
      assert {:error, changeset} = Accounts.register_user(%{
        email: "different_#{email}",
        username: username,
        password: password
      })
      assert "has already been taken" in errors_on(changeset).username
    end
  end
  
  # StreamData generators
  defp valid_email do
    gen all username <- string(:alphanumeric, min_length: 3, max_length: 20),
            domain <- string(:alphanumeric, min_length: 3, max_length: 20),
            tld <- member_of(["com", "es", "org", "net"]) do
      "#{username}@#{domain}.#{tld}"
    end
  end
  
  defp valid_username do
    string(:alphanumeric, min_length: 3, max_length: 50)
  end
  
  defp valid_password do
    gen all length <- integer(8..128),
            chars <- list_of(
              frequency([
                {3, integer(?a..?z)},
                {3, integer(?A..?Z)},
                {2, integer(?0..?9)},
                {1, member_of([?!, ?@, ?#, ?$, ?%, ?&, ?*])}
              ]),
              length: length
            ) do
      List.to_string(chars)
    end
  end
end
```


### Unit Test Examples

```elixir
defmodule Zeny.AccountsTest do
  use Zeny.DataCase
  
  alias Zeny.Accounts
  
  describe "register_user/1" do
    test "creates user with valid attributes" do
      attrs = %{
        email: "test@example.com",
        username: "testuser",
        password: "Password123!"
      }
      
      assert {:ok, %{user: user}} = Accounts.register_user(attrs)
      assert user.email == "test@example.com"
      assert user.username == "testuser"
    end
    
    test "returns error with invalid email" do
      attrs = %{
        email: "invalid-email",
        username: "testuser",
        password: "Password123!"
      }
      
      assert {:error, changeset} = Accounts.register_user(attrs)
      assert "must be a valid email address" in errors_on(changeset).email
    end
    
    test "returns error with short password" do
      attrs = %{
        email: "test@example.com",
        username: "testuser",
        password: "short"
      }
      
      assert {:error, changeset} = Accounts.register_user(attrs)
      assert "must be at least 8 characters" in errors_on(changeset).password
    end
  end
  
  describe "authenticate_user/2" do
    setup do
      {:ok, %{user: user}} = Accounts.register_user(%{
        email: "test@example.com",
        username: "testuser",
        password: "Password123!"
      })
      
      %{user: user}
    end
    
    test "authenticates with valid credentials", %{user: user} do
      assert {:ok, %{access_token: token}} = 
        Accounts.authenticate_user("test@example.com", "Password123!")
      assert is_binary(token)
    end
    
    test "returns error with invalid password" do
      assert {:error, :invalid_credentials} = 
        Accounts.authenticate_user("test@example.com", "WrongPassword")
    end
    
    test "returns error with non-existent email" do
      assert {:error, :invalid_credentials} = 
        Accounts.authenticate_user("nonexistent@example.com", "Password123!")
    end
  end
end
```

### Integration Test Example

```elixir
defmodule ZenyWeb.UserResolverTest do
  use ZenyWeb.ConnCase
  
  alias Zeny.Accounts
  
  @register_mutation """
  mutation Register($input: RegisterInput!) {
    register(input: $input) {
      accessToken
      refreshToken
      user {
        id
        email
        username
      }
    }
  }
  """
  
  test "register mutation creates user and returns tokens" do
    variables = %{
      input: %{
        email: "test@example.com",
        username: "testuser",
        password: "Password123!"
      }
    }
    
    conn = build_conn()
    conn = post(conn, "/graphql", %{query: @register_mutation, variables: variables})
    
    assert %{
      "data" => %{
        "register" => %{
          "accessToken" => access_token,
          "refreshToken" => refresh_token,
          "user" => %{
            "email" => "test@example.com",
            "username" => "testuser"
          }
        }
      }
    } = json_response(conn, 200)
    
    assert is_binary(access_token)
    assert is_binary(refresh_token)
  end
end
```

### Test Coverage Goals

- **Critical Paths**: 90%+ coverage (authentication, authorization, payment processing)
- **Business Logic**: 80%+ coverage (event management, user management, company management)
- **Utilities**: 70%+ coverage (helpers, formatters, validators)
- **Overall**: 80%+ coverage across the codebase

### CI/CD Test Pipeline

```yaml
# .github/workflows/test.yml
name: Test

on: [push, pull_request]

jobs:
  test:
    runs-on: ubuntu-latest
    
    services:
      postgres:
        image: postgres:15
        env:
          POSTGRES_PASSWORD: postgres
        options: >-
          --health-cmd pg_isready
          --health-interval 10s
          --health-timeout 5s
          --health-retries 5
      
      redis:
        image: redis:7
        options: >-
          --health-cmd "redis-cli ping"
          --health-interval 10s
          --health-timeout 5s
          --health-retries 5
    
    steps:
      - uses: actions/checkout@v3
      
      - name: Set up Elixir
        uses: erlef/setup-beam@v1
        with:
          elixir-version: '1.15'
          otp-version: '26'
      
      - name: Install dependencies
        run: mix deps.get
        working-directory: apps/api
      
      - name: Run tests
        run: mix test --cover
        working-directory: apps/api
        env:
          MIX_ENV: test
          DATABASE_URL: postgres://postgres:postgres@localhost/zeny_test
          REDIS_URL: redis://localhost:6379
      
      - name: Check coverage
        run: mix coveralls.json
        working-directory: apps/api
      
      - name: Upload coverage
        uses: codecov/codecov-action@v3
        with:
          files: apps/api/cover/excoveralls.json
```


## Implementation Phases

### Phase 1: Core Infrastructure (Weeks 1-2)

**Deliverables**:
- Monorepo setup with Nx
- Docker Compose development environment
- PostgreSQL database with initial migrations
- Redis setup for caching and sessions
- Basic Phoenix API with health check endpoint
- CI/CD pipeline with linting and testing

**Acceptance Criteria**:
- `docker-compose up` starts all services
- Database migrations run successfully
- Health check endpoint returns 200
- CI pipeline runs on every commit

### Phase 2: Authentication & Authorization (Weeks 3-4)

**Deliverables**:
- User registration and login (email/password)
- JWT token generation and validation (RS256)
- Refresh token flow
- Password reset flow
- Phone verification with OTP
- 2FA with TOTP
- OAuth2 integration (Google, Apple)
- RBAC implementation
- Session management

**Acceptance Criteria**:
- All authentication flows work end-to-end
- Tokens expire correctly
- 2FA can be enabled and used
- OAuth providers authenticate successfully
- Role-based access control enforces permissions

### Phase 3: User & Company Management (Weeks 5-6)

**Deliverables**:
- User profile management
- Avatar upload and processing
- Company creation and management
- Company logo upload
- Manager invitation flow
- Multi-tenancy support
- Audit logging for sensitive actions

**Acceptance Criteria**:
- Users can update profiles
- Images are uploaded, processed, and served via CDN
- Companies can be created and managed
- Managers can be invited and assigned roles
- Audit logs capture all required actions

### Phase 4: Event & Venue Management (Week 7)

**Deliverables**:
- Event CRUD operations
- Event visibility management (draft/published/archived)
- Venue CRUD operations
- Event-venue associations
- Event categorization and tagging

**Acceptance Criteria**:
- Events can be created, updated, and deleted
- Visibility transitions work correctly
- Venues can be created and associated with events
- Events are properly categorized

### Phase 5: Search & Discovery (Week 8)

**Deliverables**:
- Meilisearch integration
- Event indexing on publish
- Full-text search on events
- Filtering by category, date, venue
- Search result pagination

**Acceptance Criteria**:
- Events are indexed when published
- Search returns relevant results within 100ms
- Filters work correctly
- Pagination handles large result sets

### Phase 6: Frontend Applications (Weeks 9-11)

**Deliverables**:
- Next.js web platform with authentication
- Consumer mobile app (Expo) with authentication
- Manager mobile app (Expo) with authentication
- Backoffice with admin features
- Shared UI component library
- GraphQL client code generation

**Acceptance Criteria**:
- All applications can authenticate users
- Web platform displays events and allows browsing
- Mobile apps provide native experience
- Backoffice provides admin functionality
- Components are reusable across applications

### Phase 7: Background Jobs & Notifications (Week 12)

**Deliverables**:
- Oban job queue setup
- Email sending jobs
- SMS sending jobs
- Image processing jobs
- Webhook processing jobs
- Notification preferences

**Acceptance Criteria**:
- Emails are sent asynchronously
- SMS notifications work
- Images are processed in background
- Webhooks are processed reliably
- Users can manage notification preferences

### Phase 8: Security Hardening (Week 13)

**Deliverables**:
- Rate limiting implementation
- Anti-scraping measures
- Input validation and sanitization
- XSS protection
- CSRF protection
- Security headers
- Secrets management

**Acceptance Criteria**:
- Rate limits are enforced
- Malicious input is rejected
- Security headers are set correctly
- Secrets are not exposed in logs or errors

### Phase 9: Monitoring & Observability (Week 14)

**Deliverables**:
- Structured logging
- Prometheus metrics
- Error tracking (Sentry)
- Performance monitoring
- Health check endpoints
- Alerting setup

**Acceptance Criteria**:
- Logs are structured and searchable
- Metrics are collected and visualized
- Errors are tracked and reported
- Performance is monitored
- Alerts fire for critical issues

### Phase 10: Testing & Documentation (Week 15)

**Deliverables**:
- Comprehensive unit tests
- Property-based tests for critical paths
- Integration tests
- E2E tests
- API documentation
- Developer documentation
- Deployment documentation

**Acceptance Criteria**:
- Test coverage exceeds 80%
- All correctness properties have tests
- E2E tests cover critical user flows
- Documentation is complete and accurate

### Phase 11: Production Readiness (Week 16)

**Deliverables**:
- Production environment setup
- Database backup and recovery
- Disaster recovery plan
- Performance optimization
- Load testing
- Security audit
- Production deployment

**Acceptance Criteria**:
- System handles 50,000 concurrent users
- API response time p99 < 300ms
- Backups are automated and tested
- Security audit passes
- Production deployment succeeds

## Deployment Strategy

### Environment Progression

**Development** → **Staging** → **Production**

Each environment has separate:
- Database instances
- Redis instances
- S3 buckets
- API keys and secrets
- Domain names

### Deployment Process

1. **Code Review**: All changes require peer review
2. **CI Pipeline**: Automated tests, linting, type checking
3. **Staging Deployment**: Automatic on merge to main branch
4. **Staging Verification**: Manual testing in staging environment
5. **Production Approval**: Manual approval required
6. **Production Deployment**: Blue-green deployment with rollback capability
7. **Post-Deployment Monitoring**: Monitor metrics and errors for 24 hours

### Database Migration Strategy

**Zero-Downtime Migrations**:
1. Add new columns as nullable
2. Deploy code that writes to both old and new columns
3. Backfill data in background job
4. Deploy code that reads from new columns
5. Remove old columns in subsequent migration

**Rollback Plan**:
- Keep previous version deployed for quick rollback
- Database migrations are reversible where possible
- Feature flags allow disabling new features without redeployment

## Conclusion

This design document provides a comprehensive technical specification for the Core Platform Foundation of ZENY. The architecture is designed for scalability, security, and maintainability, with clear separation of concerns and well-defined interfaces.

The implementation follows a phased approach over 16 weeks, with each phase delivering concrete, testable functionality. The dual testing strategy of unit tests and property-based tests ensures both specific scenarios and general correctness are verified.

Key architectural decisions:
- **Elixir/Phoenix** for backend provides excellent concurrency and real-time capabilities
- **GraphQL** offers type-safe, efficient API for frontend applications
- **JWT with RS256** provides secure, stateless authentication
- **Multi-tenancy** via company-scoped roles enables SaaS model
- **Property-based testing** ensures correctness at scale
- **Horizontal scaling** via stateless API and distributed caching

The system is designed to meet the performance targets of <300ms p99 response time and 50,000 concurrent users through careful caching, database optimization, and horizontal scaling capabilities.



---

## Extended Design (TFG Demo Completion)

This section covers the design for Requirements 76–91 and Phases 12–17 in `tasks.md`. It builds on every earlier component and does not replace any of the Core Platform Foundation design decisions above.

### Scope and Guiding Principles

- Demo-grade, not hyperscale: Phase 12–17 design choices favor simplicity and easy local/NAS operation over multi-region resilience.
- No schema churn for already-deployed tables: new concerns (tickets, scans) add new tables, they do not reshape existing ones.
- Security, audit, i18n, and observability guarantees from Requirements 1–75 still apply. Every new mutation is covered by audit logs and rate limits.
- Feature flags gate heavy integrations (Stripe, push) so the platform keeps booting when credentials are missing.

### Phase 12 — Technical Debt Hardening

**Coverage closure (Req 76.1, 76.2)**

- Target modules: `Zeny.Events.*`, `Zeny.Search.*`, `Zeny.Webhooks.*`, `Zeny.GracefulDegradation`.
- Tests use existing `DataCase` and `ConnCase` helpers; property tests reuse `StreamData` generators.
- CI gate: `mix coveralls.post --min-coverage 80` blocks merges when coverage drops, enforced in `.github/workflows/api.yml`.

**GraphQL limits (Req 76.3, 76.4)**

- Module `ZenyWeb.Schema.Limits` wraps Absinthe's pipeline:
  - Depth check via `Absinthe.Phase.Document.Complexity.Analysis` + custom `Phase.Document.Depth` with `max_depth: 10`.
  - Complexity budget of 200 points configured through `Absinthe.Middleware.Complexity`.
  - Connections cost 10 points per level; collection filters add 1 point; scalars are free.
- Violations short-circuit before resolvers and return `%{code: "QUERY_TOO_COMPLEX", message: ...}`.

**ForceSSL in tests (Req 76.5)**

- `config/test.exs` sets `config :zeny, ZenyWeb.Endpoint, force_ssl: false`.
- `ZenyWeb.Plugs.ForceSSL` honors `Application.get_env(:zeny, :force_ssl?, true)` at runtime.

**Missing resolvers (Req 76.6)**

- `ZenyWeb.Resolvers.CompanyResolver.my_company/2`: returns the first `UserCompanyRole` company for the current user with `COMPANY_ADMIN` preferred over `MANAGER`.
- `ZenyWeb.Resolvers.EventResolver.my_company_events/2`: reuses the existing events query with an implicit filter on the caller's company roles; supports cursor pagination.
- Both resolvers require authentication and emit an audit entry on access for backoffice parity.

### Phase 13 — Internationalization

**Backend (Req 77)**

- `Zeny.Gettext` configured with `es` as default and `en` as fallback alternative.
- `ZenyWeb.Plugs.Locale` resolves the request locale in order: authenticated user preference → `Accept-Language` header → default.
- Absinthe middleware `ZenyWeb.Middleware.Locale` reads the Plug locale and stores it in the resolution context so resolvers can call `Gettext.with_locale/3`.
- Email templates move from static HEEx to `Phoenix.Template` per locale: `priv/gettext/<locale>/LC_MESSAGES/emails.po` + `templates/emails/<name>.<locale>.html.heex`.

**Frontend (Req 78)**

- Web and Backoffice: `next-intl` with route group `[locale]/` and locale-aware middleware. Translation catalogs live in `apps/<app>/messages/{es,en}.json`.
- Mobile: `i18next` with `expo-localization`. Catalogs live in `apps/<app>/src/i18n/{es,en}.json` bundled at build time.
- Language switcher component lives in `@zeny/ui`, wired to the user profile through a shared `useLocale()` hook from `@zeny/api-client`.
- Missing-key fallback: all apps log a `console.warn` in development when a key resolves via fallback; production strips the warning.

**Translation delivery pipeline**

- A `mix gettext.extract --merge` task in CI keeps `.pot` files up to date.
- A `pnpm i18n:extract` script (using `@formatjs/cli`) keeps web/backoffice catalogs in sync.
- Mobile catalogs are maintained manually (small enough footprint) with a lint rule that fails the build when a catalog is missing an English or Spanish key.

### Phase 14 — Deployment

**Local (Req 79)**

- `scripts/start-local.sh` boots `docker compose up -d` for data stores then spawns API, web, backoffice, and Expo in parallel (concurrently on POSIX, `Start-Process` on Windows).
- `docker-compose.local-prod.yml` builds production-style multi-stage images:
  - `apps/api/Dockerfile`: elixir:1.15 → alpine release
  - `apps/web/Dockerfile`: node:20 → `next build` → `next start` with `output: "standalone"`
  - `apps/backoffice/Dockerfile`: same pattern as web
- Demo seed: `priv/repo/seeds/demo.exs` orchestrates deterministic factories from `Zeny.Factory` and downloads sample imagery lazily into the storage adapter.

**NAS (Req 80)**

```
┌────────────────────────────┐
│ Home router (port 80/443)  │
└──────────────┬─────────────┘
               │
        ┌──────▼──────┐
        │ Traefik v3  │◄── Let's Encrypt (HTTP-01)
        └──────┬──────┘
               │
   ┌───────────┼──────────────┐
   ▼           ▼              ▼
 api:4000  web:3000      backoffice:3001
   │            │              │
   ▼            ▼              ▼
 postgres   redis         meilisearch
   │            │              │
   └──────┬─────┴────────┬─────┘
          ▼              ▼
       /volumes/postgres  /volumes/uploads
```

- Traefik static config: `infrastructure/nas/traefik.yml` with ACME email from env.
- Nightly backup: `infrastructure/nas/backup.sh` runs `pg_dumpall | age --passphrase` into `/volumes/backups` with a 14-day rotation.
- Deploy script: `scripts/deploy-nas.sh` SSHes over a configured `NAS_HOST`, `rsync`s the compose file, pulls the latest `ghcr.io/.../zeny-*` images, and performs a rolling `docker compose up -d`.

**AWS (Req 81)**

- Full EKS stack unchanged; the cost estimator script `infrastructure/docs/aws-cost-estimate.md` captures monthly totals by size.
- Lightweight alternative: Terraform module `infrastructure/terraform/modules/single-ec2` provisions one EC2 + optional RDS + optional ElastiCache, reusing the NAS compose file as user-data.
- Decision matrix: local (free) → NAS (hardware only) → single EC2 (~$40/mo) → full EKS (~$400/mo).
- Rotation Lambda placeholder is guarded by `enable_secret_rotation = false` in `staging.tfvars`/`demo.tfvars`.

### Phase 15 — Frontend Completion

**Web (Req 82)**

- New route tree:
  - `app/(public)/page.tsx` — landing
  - `app/(public)/events/[id]/page.tsx` — event detail with ticket CTA
  - `app/(dashboard)/me/page.tsx` — user dashboard
- Theme provider lives in `@zeny/ui/theme` and hydrates from a cookie set by the middleware to avoid FOUC.
- Skeleton components come from `@zeny/ui` (`Skeleton`, `SkeletonList`, `SkeletonCard`).
- Toast system uses `sonner`, wrapped in `@zeny/ui` so both web and backoffice share the same API.

**Consumer mobile (Req 83)**

- OAuth handled by `expo-auth-session/providers/google` and a custom Apple Sign-In provider; tokens are exchanged with the API's existing `loginWithOAuth` mutation.
- Marketplace screen uses `FlashList` for horizontal sections and a virtualized category list.
- Artist/organizer profile reuses `myCompany` resolver data shape but with public-facing fields only.
- Skeletons: `react-native-reanimated` powered shimmer in `@zeny/ui/native`.
- Deep links registered via `expo-router` `useLinking` config with `zeny://event/:id`, `zeny://ticket/:id`, `zeny://artist/:id`, and matching HTTPS intents.

**Manager mobile (Req 84)**

- Venue picker: new `VenueCombobox` component driven by the venues GraphQL query with client-side fuzzy search via `fuse.js`.
- Stats screen reads from a new `eventStats` resolver that returns zeros when the tickets domain has no data yet.
- Dashboard: a react-native stack of cards built from `@zeny/ui/native` primitives.

**Backoffice (Req 85)**

- Charts via `recharts`, wrapped in server components when possible and hydrated lazily.
- Bulk actions open a confirmation drawer; the API exposes `bulkAssignRole`, `bulkUpdateEventVisibility` mutations that accept arrays of IDs (≤ 500) and enqueue background jobs for larger sets.
- CSV exports built by `NimbleCSV` in the API and streamed via a signed URL.

### Phase 16 — Ticket Domain

**Data model**

```mermaid
erDiagram
    events ||--o{ ticket_types : "offers"
    ticket_types ||--o{ tickets : "instantiates"
    orders ||--o{ tickets : "contains"
    users ||--o{ orders : "places"

    ticket_types {
        uuid id PK
        uuid event_id FK
        string name
        text description
        integer price_cents
        string currency
        integer quantity
        integer sold_count
        timestamptz sale_start
        timestamptz sale_end
        timestamp created_at
        timestamp updated_at
    }

    orders {
        uuid id PK
        uuid user_id FK
        uuid event_id FK
        integer total_cents
        string currency
        string status
        string payment_provider
        string payment_id
        jsonb metadata
        timestamp created_at
        timestamp updated_at
    }

    tickets {
        uuid id PK
        uuid ticket_type_id FK
        uuid order_id FK
        uuid user_id FK
        string status
        string qr_code_hash
        text totp_secret_encrypted
        timestamptz reserved_until
        timestamptz validated_at
        uuid validated_by
        timestamp created_at
        timestamp updated_at
    }
```

- Prices stored in integer cents to avoid floating math; `price_cents ≥ 0`, `quantity > 0`, `sale_start < sale_end` enforced via check constraints.
- `tickets.status` ∈ {pending, active, used, cancelled, refunded}; transitions encoded in `Zeny.Tickets.Policy`.
- `tickets.reserved_until` drives the 15-minute reservation window.

**Context modules**

- `Zeny.TicketTypes`: CRUD, guarded by company role checks.
- `Zeny.Orders`: purchase orchestration, integrates with `Zeny.Payments.Stripe`.
- `Zeny.Tickets`: activation, cancellation, QR generation, scan surface.
- `Zeny.Payments.Stripe`: PaymentIntent creation, idempotency keys (`order:<id>`), webhook handlers reusing the existing verification plug.

**Purchase sequence**

```mermaid
sequenceDiagram
    participant Client
    participant API
    participant DB
    participant Stripe
    participant Oban

    Client->>API: purchaseTickets(input)
    API->>DB: BEGIN; SELECT FOR UPDATE ticket_type
    API->>DB: INSERT order (pending), INSERT tickets (pending, reserved_until)
    API->>Stripe: CreatePaymentIntent(amount, idempotency)
    Stripe-->>API: client_secret
    API-->>Client: {order, clientSecret}

    Client->>Stripe: confirmCardPayment(clientSecret)
    Stripe-->>Client: success / failure

    Stripe->>API: webhook payment_intent.succeeded
    API->>DB: UPDATE order=paid, tickets=active
    API->>Oban: EnqueueTicketConfirmationEmail
    API-->>Stripe: 200 OK
```

- On `payment_intent.payment_failed` or reservation expiry Oban job, order goes to `failed` and inventory is released.
- Ticket PDFs generated by `Zeny.Tickets.Pdf` (using `chromic_pdf`) and attached to the confirmation email.

### Phase 16 — Scanner Subsystem (continued)

**TOTP QR payload**

- QR payload: `v1.<ticket_id>.<totp_code>.<device_hint>` base32-encoded.
- TOTP secret stored encrypted at rest (`Zeny.Vault`), decrypted only inside `packages/totp` runtime.
- Scanner accepts ±1 time step to tolerate clock drift.

**Online scan flow**

```mermaid
sequenceDiagram
    participant Scanner
    participant API
    participant DB
    participant Channel as PubSub

    Scanner->>API: scanTicket(qr, scanner_session_id)
    API->>DB: lookup ticket, verify TOTP
    alt valid
        API->>DB: UPDATE ticket SET status='used', validated_at=now()
        API->>Channel: broadcast({event_id, ticket_id, :used})
        API-->>Scanner: {:ok, :valid}
    else already used
        API-->>Scanner: {:error, :already_used}
    else invalid
        API-->>Scanner: {:error, :invalid}
    end
```

**Offline scan flow**

- Before the event, the Manager_App calls `downloadTicketHashes(event_id)` and receives an encrypted bundle.
- Bundle stored with AES-256-GCM in SecureStore; the key is generated per device.
- Offline validation compares the decoded QR hash against the bundle and marks the scan `queued`.
- When online, `syncScans(mutations)` submits queued scans; server uses `first(validated_at)` as the authoritative resolution.

**Revocation broadcast**

- `ZenyWeb.ScannerChannel` topic: `scanner:event:<event_id>`.
- Revocations publish `%{ticket_id: id, reason: :revoked}`; connected scanners update their local cache. Offline scanners pick up the update on next sync.

### Phase 17 — Demo Polish

- Demo data seed deterministic through a shared `:rand.seed/1` call so screenshots remain stable for the TFG defense.
- Push notifications implemented with `expo-notifications`; feature flag `push_enabled?` allows running the demo without Expo credentials.
- Open Graph metadata generated server-side in Next.js `generateMetadata` functions, driven by the event payload.
- Onboarding flow stored in `apps/mobile-user/src/onboarding/`, gated by an AsyncStorage boolean.
- TFG artifacts stored under `docs/tfg/`:
  - `docs/tfg/c4/` for C4 diagrams (PlantUML sources + rendered SVGs)
  - `docs/tfg/report/` Markdown chapters for the written report
  - `docs/tfg/slides/` presentation source (Marp)
  - `docs/tfg/video/` for the backup demo recording

### Cross-Cutting Concerns

**Security**

- Every new mutation (`purchaseTickets`, `scanTicket`, `bulkAssignRole`, `bulkUpdateEventVisibility`, `setLanguage`) is subject to the existing RBAC middleware, audit logging, and rate limits.
- Stripe secrets are managed through `Zeny.Secrets` and never logged; ticket TOTP secrets use the same vault backend.

**Observability**

- New telemetry events: `[:zeny, :tickets, :purchase]`, `[:zeny, :tickets, :reservation_expired]`, `[:zeny, :scan, :attempt]`, `[:zeny, :scan, :synced]`, `[:zeny, :i18n, :missing_key]`.
- Grafana dashboard `zeny-demo.json` overlays ticket sales, scan throughput, and i18n cache miss rate for the TFG demo.

**Testing Strategy**

- Unit tests for every new context module.
- Property tests for: TOTP verification (drift tolerance), ticket state machine transitions, scan conflict resolution, locale fallback, cache eviction after sync.
- Integration tests through `ConnCase` cover end-to-end purchase, scan, revocation, and locale resolution.
- Playwright coverage extended with at least one flow per new user-facing feature; mobile coverage handled by `maestro` flows where feasible, otherwise exercised manually against the demo environment.

### Success Criteria (Extended)

The TFG demo is complete when:

1. All tasks in Phases 12–17 are checked in `tasks.md`.
2. API coverage ≥ 80% with critical-path modules ≥ 90%.
3. GraphQL depth and complexity limits reject out-of-budget queries.
4. Web, backoffice, consumer, and manager apps fully render in ES and EN with a working switcher.
5. Local, NAS, and AWS deployment paths are documented and at least one (local or NAS) is reproducibly usable.
6. A consumer can buy a ticket end-to-end on the demo environment.
7. A manager can scan a ticket online and offline, and revocations propagate to online scanners within one second.
8. C4 diagrams, technical report, and presentation materials are committed and reviewed.
