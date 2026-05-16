# ZENY Architecture Diagrams

C4 model architecture diagrams for the ZENY ticketing platform.
All diagrams use Mermaid syntax and can be rendered in any Markdown viewer with Mermaid support.

---

## Level 1: System Context Diagram

Shows ZENY as a single system and its relationships with external actors and services.

```mermaid
graph TB
    %% External Actors
    Consumer([Consumer<br/>Browses events, purchases tickets])
    Manager([Event Manager<br/>Creates events, scans tickets])
    Admin([ZENY Admin<br/>Platform operations, support])

    %% ZENY System
    ZENY[ZENY Platform<br/>SaaS Ticketing System<br/>Elixir/Phoenix + Next.js + Expo]

    %% External Services
    Stripe[Stripe<br/>Payment Processing]
    Redsys[Redsys<br/>Payment Processing]
    PayPal[PayPal<br/>Payment Processing]
    Google[Google OAuth<br/>Authentication Provider]
    Apple[Apple Sign-In<br/>Authentication Provider]
    Twilio[Twilio / Vonage<br/>SMS OTP Delivery]
    EmailSvc[Email Service<br/>Transactional Email]
    S3[S3-Compatible Storage<br/>File & Media Storage]

    %% Relationships
    Consumer -->|Browses events, buys tickets<br/>via mobile app & web| ZENY
    Manager -->|Manages events, scans tickets<br/>via manager app & web| ZENY
    Admin -->|Administers platform<br/>via backoffice| ZENY

    ZENY -->|Processes payments| Stripe
    ZENY -->|Processes payments| Redsys
    ZENY -->|Processes payments| PayPal
    ZENY -->|Authenticates users| Google
    ZENY -->|Authenticates users| Apple
    ZENY -->|Sends SMS OTP| Twilio
    ZENY -->|Sends emails| EmailSvc
    ZENY -->|Stores files & media| S3

    %% Styling
    classDef person fill:#08427B,color:#fff,stroke:#052E56
    classDef system fill:#1168BD,color:#fff,stroke:#0B4884
    classDef external fill:#999999,color:#fff,stroke:#6B6B6B

    class Consumer,Manager,Admin person
    class ZENY system
    class Stripe,Redsys,PayPal,Google,Apple,Twilio,EmailSvc,S3 external
```

---

## Level 2: Container Diagram

Shows the major containers (applications, data stores, services) that compose the ZENY platform.

```mermaid
graph TB
    %% External Actors
    Consumer([Consumer])
    Manager([Event Manager])
    Admin([ZENY Admin])

    subgraph "ZENY Platform"
        %% Client Applications
        subgraph "Client Applications"
            MobileUser[Mobile User App<br/>Expo / React Native<br/>Consumer ticket app]
            MobileManager[Mobile Manager App<br/>Expo / React Native<br/>Scanner + event mgmt]
            Web[Web Platform<br/>Next.js 14+<br/>Public site + dashboard]
            Backoffice[Backoffice<br/>Next.js 14+<br/>Admin panel]
        end

        %% API Layer
        subgraph "API Layer"
            API[Phoenix API<br/>Elixir / Phoenix<br/>GraphQL + REST webhooks]
            Channels[Phoenix Channels<br/>WebSocket<br/>Real-time updates]
            ObanWorkers[Oban Workers<br/>Background Jobs<br/>Emails, webhooks, async tasks]
        end

        %% Data Layer
        subgraph "Data Layer"
            Postgres[(PostgreSQL<br/>Primary Database<br/>Users, events, tickets, audit)]
            Redis[(Redis<br/>Cache, sessions,<br/>rate limiting, locks)]
            Meilisearch[(Meilisearch<br/>Full-text Search<br/>Events, venues)]
            ObjectStore[(S3-Compatible<br/>File Storage<br/>Avatars, logos, media)]
        end

        %% Shared Packages
        subgraph "Shared Packages (Nx)"
            UI["@zeny/ui<br/>React Components"]
            Types["@zeny/types<br/>TypeScript Types"]
            ApiClient["@zeny/api-client<br/>GraphQL Client"]
            TOTP["@zeny/totp<br/>Crypto Helpers"]
            Config["@zeny/config<br/>Shared Config"]
        end
    end

    %% External Services
    Stripe[Stripe]
    Twilio[Twilio/Vonage]
    EmailSvc[Email Service]
    OAuth[Google/Apple OAuth]

    %% Actor connections
    Consumer --> MobileUser
    Consumer --> Web
    Manager --> MobileManager
    Manager --> Web
    Admin --> Backoffice

    %% Client to API
    MobileUser -->|GraphQL over HTTPS| API
    MobileUser -->|WebSocket| Channels
    MobileManager -->|GraphQL + REST| API
    MobileManager -->|WebSocket| Channels
    Web -->|GraphQL over HTTPS| API
    Backoffice -->|GraphQL over HTTPS| API

    %% Shared packages usage
    MobileUser -.->|uses| UI
    MobileUser -.->|uses| ApiClient
    MobileManager -.->|uses| TOTP
    Web -.->|uses| UI
    Web -.->|uses| ApiClient
    Backoffice -.->|uses| UI

    %% API to Data
    API --> Postgres
    API --> Redis
    API --> Meilisearch
    API --> ObjectStore
    ObanWorkers --> Postgres
    Channels --> Redis

    %% API to External
    API --> Stripe
    ObanWorkers --> Twilio
    ObanWorkers --> EmailSvc
    API --> OAuth

    %% Styling
    classDef person fill:#08427B,color:#fff,stroke:#052E56
    classDef container fill:#438DD5,color:#fff,stroke:#2E6295
    classDef datastore fill:#438DD5,color:#fff,stroke:#2E6295
    classDef external fill:#999999,color:#fff,stroke:#6B6B6B
    classDef package fill:#85BBF0,color:#000,stroke:#5D99C6

    class Consumer,Manager,Admin person
    class MobileUser,MobileManager,Web,Backoffice,API,Channels,ObanWorkers container
    class Postgres,Redis,Meilisearch,ObjectStore datastore
    class Stripe,Twilio,EmailSvc,OAuth external
    class UI,Types,ApiClient,TOTP,Config package
```

---

## Level 3: Component Diagram (API Container)

Shows the internal components of the Phoenix API — contexts, resolvers, middleware, and workers.

```mermaid
graph TB
    subgraph "Phoenix API Container"
        %% Web Layer
        subgraph "Web Layer (ZenyWeb)"
            Router[Phoenix Router<br/>HTTP routing, plugs]
            GraphQL[Absinthe GraphQL<br/>Schema, types, resolvers]
            REST[REST Controllers<br/>Webhooks, scanner endpoints]
            Middleware[Middleware Pipeline<br/>Auth, rate-limit, logging]
        end

        %% Resolvers
        subgraph "GraphQL Resolvers"
            AuthResolver[Auth Resolver<br/>Login, register, refresh, 2FA]
            UserResolver[User Resolver<br/>Profile, sessions, preferences]
            CompanyResolver[Company Resolver<br/>CRUD, invitations, roles]
            EventResolver[Event Resolver<br/>CRUD, visibility, search]
            VenueResolver[Venue Resolver<br/>CRUD, geolocation]
            AdminResolver[Admin Resolver<br/>Audit logs, user mgmt]
        end

        %% Business Logic Contexts
        subgraph "Business Contexts"
            Accounts[Zeny.Accounts<br/>Registration, profiles,<br/>password reset]
            Auth[Zeny.Auth<br/>JWT, OAuth2, 2FA,<br/>token rotation]
            Companies[Zeny.Companies<br/>Company mgmt,<br/>invitations, multi-tenancy]
            Events[Zeny.Events<br/>Event CRUD,<br/>visibility, categories]
            Venues[Zeny.Venues<br/>Venue CRUD,<br/>geolocation]
            Authorization[Zeny.Authorization<br/>RBAC, permission checks,<br/>role hierarchy]
            Audit[Zeny.Audit<br/>Immutable logging,<br/>compliance]
            Payments[Zeny.Payments<br/>Provider abstraction,<br/>Stripe/Redsys/PayPal]
            Notifications[Zeny.Notifications<br/>Email, SMS, push]
            Storage[Zeny.Storage<br/>File upload/download,<br/>image processing]
            Search[Zeny.Search<br/>Meilisearch indexing,<br/>query building]
        end

        %% Infrastructure
        subgraph "Infrastructure"
            Guardian[Guardian<br/>JWT signing/verification]
            Ecto[Ecto<br/>DB access, changesets,<br/>migrations]
            Oban[Oban<br/>Job queue, retries,<br/>scheduling]
            PubSub[Phoenix PubSub<br/>Real-time broadcast]
            RateLimiter[Rate Limiter<br/>Redis-backed,<br/>per-IP & per-user]
            Telemetry[Telemetry<br/>Metrics, tracing,<br/>Prometheus export]
        end
    end

    %% External connections
    Postgres[(PostgreSQL)]
    Redis[(Redis)]
    MeiliExt[(Meilisearch)]
    S3Ext[(S3 Storage)]

    %% Flow: Web → Resolvers → Contexts → Infra
    Router --> GraphQL
    Router --> REST
    GraphQL --> Middleware
    Middleware --> AuthResolver
    Middleware --> UserResolver
    Middleware --> CompanyResolver
    Middleware --> EventResolver
    Middleware --> VenueResolver
    Middleware --> AdminResolver

    AuthResolver --> Auth
    AuthResolver --> Accounts
    UserResolver --> Accounts
    CompanyResolver --> Companies
    EventResolver --> Events
    VenueResolver --> Venues
    AdminResolver --> Audit

    %% Context dependencies
    Auth --> Guardian
    Auth --> Authorization
    Accounts --> Ecto
    Companies --> Ecto
    Events --> Ecto
    Events --> Search
    Venues --> Ecto
    Audit --> Ecto
    Payments --> Oban
    Notifications --> Oban
    Authorization --> Ecto

    %% Infrastructure to external
    Ecto --> Postgres
    RateLimiter --> Redis
    PubSub --> Redis
    Search --> MeiliExt
    Storage --> S3Ext
    Oban --> Postgres
    Telemetry -.->|exports| Prometheus[Prometheus]

    %% Styling
    classDef web fill:#438DD5,color:#fff,stroke:#2E6295
    classDef resolver fill:#85BBF0,color:#000,stroke:#5D99C6
    classDef context fill:#1168BD,color:#fff,stroke:#0B4884
    classDef infra fill:#2D882D,color:#fff,stroke:#1E5C1E
    classDef datastore fill:#999999,color:#fff,stroke:#6B6B6B

    class Router,GraphQL,REST,Middleware web
    class AuthResolver,UserResolver,CompanyResolver,EventResolver,VenueResolver,AdminResolver resolver
    class Accounts,Auth,Companies,Events,Venues,Authorization,Audit,Payments,Notifications,Storage,Search context
    class Guardian,Ecto,Oban,PubSub,RateLimiter,Telemetry infra
    class Postgres,Redis,MeiliExt,S3Ext,Prometheus datastore
```

---

## Level 4: Deployment Diagrams

### Local Development (Docker Compose)

```mermaid
graph TB
    subgraph "Developer Machine"
        subgraph "Docker Compose Network"
            APIContainer[Phoenix API<br/>localhost:4000<br/>Hot reload enabled]
            PGContainer[(PostgreSQL 16<br/>localhost:5432<br/>Volume: pgdata)]
            RedisContainer[(Redis 7<br/>localhost:6379<br/>Volume: redisdata)]
            MeiliContainer[(Meilisearch<br/>localhost:7700<br/>Volume: meilidata)]
            MailhogContainer[Mailhog<br/>localhost:8025<br/>SMTP: 1025]
            MinioContainer[(MinIO<br/>localhost:9000<br/>S3-compatible)]
        end

        subgraph "Host Processes (pnpm/Nx)"
            WebDev[Next.js Web<br/>localhost:3000<br/>HMR enabled]
            BackofficeDev[Next.js Backoffice<br/>localhost:3001<br/>HMR enabled]
            MobileUser[Expo Mobile User<br/>localhost:8081<br/>Metro bundler]
            MobileManager[Expo Mobile Manager<br/>localhost:8082<br/>Metro bundler]
        end

        subgraph "Observability (optional)"
            Jaeger[Jaeger<br/>localhost:16686<br/>Tracing UI]
        end
    end

    WebDev -->|GraphQL| APIContainer
    BackofficeDev -->|GraphQL| APIContainer
    MobileUser -->|GraphQL| APIContainer
    MobileManager -->|GraphQL| APIContainer

    APIContainer --> PGContainer
    APIContainer --> RedisContainer
    APIContainer --> MeiliContainer
    APIContainer --> MinioContainer
    APIContainer --> MailhogContainer
    APIContainer -.->|traces| Jaeger

    classDef container fill:#438DD5,color:#fff,stroke:#2E6295
    classDef datastore fill:#2D882D,color:#fff,stroke:#1E5C1E
    classDef host fill:#85BBF0,color:#000,stroke:#5D99C6
    classDef observability fill:#F5A623,color:#000,stroke:#C4841D

    class APIContainer,MailhogContainer container
    class PGContainer,RedisContainer,MeiliContainer,MinioContainer datastore
    class WebDev,BackofficeDev,MobileUser,MobileManager host
    class Jaeger observability
```

### NAS Deployment (Docker + Caddy)

```mermaid
graph TB
    subgraph "Internet"
        Users([Users<br/>Web & Mobile])
        Cloudflare[Cloudflare DNS<br/>+ DDoS Protection]
    end

    subgraph "NAS Server (Synology/QNAP)"
        subgraph "Reverse Proxy"
            Caddy[Caddy<br/>Auto HTTPS (Let's Encrypt)<br/>Reverse proxy + headers]
        end

        subgraph "Application Containers (Docker)"
            API[Phoenix API<br/>Port 4000<br/>2 replicas]
            Web[Next.js Web<br/>Port 3000<br/>SSR mode]
            BackofficeNAS[Next.js Backoffice<br/>Port 3001<br/>SSR mode]
        end

        subgraph "Data Containers (Docker)"
            PG[(PostgreSQL 16<br/>Port 5432<br/>Volume: /volume1/docker/pg)]
            Redis[(Redis 7<br/>Port 6379<br/>AOF persistence)]
            Meili[(Meilisearch<br/>Port 7700<br/>Volume: /volume1/docker/meili)]
        end

        subgraph "Storage"
            NASVolume[(NAS Volume<br/>/volume1/zeny-files<br/>Shared folder as S3)]
        end

        subgraph "Monitoring"
            Prometheus[Prometheus<br/>Metrics collection]
            Grafana[Grafana<br/>Dashboards]
        end
    end

    Users --> Cloudflare
    Cloudflare -->|HTTPS| Caddy

    Caddy -->|zeny.es/*| Web
    Caddy -->|backoffice.zeny.es/*| BackofficeNAS
    Caddy -->|api.zeny.es/*| API

    API --> PG
    API --> Redis
    API --> Meili
    API --> NASVolume

    Web -->|GraphQL| API
    BackofficeNAS -->|GraphQL| API

    Prometheus --> API
    Prometheus --> PG
    Grafana --> Prometheus

    classDef internet fill:#08427B,color:#fff,stroke:#052E56
    classDef proxy fill:#F5A623,color:#000,stroke:#C4841D
    classDef app fill:#438DD5,color:#fff,stroke:#2E6295
    classDef data fill:#2D882D,color:#fff,stroke:#1E5C1E
    classDef monitoring fill:#85BBF0,color:#000,stroke:#5D99C6

    class Users internet
    class Cloudflare,Caddy proxy
    class API,Web,BackofficeNAS app
    class PG,Redis,Meili,NASVolume data
    class Prometheus,Grafana monitoring
```

### AWS Production Deployment (EKS + Managed Services)

```mermaid
graph TB
    subgraph "Internet"
        Users([Users<br/>Global])
        CDN[CloudFront CDN<br/>Static assets + caching]
    end

    subgraph "AWS Cloud"
        subgraph "Edge"
            WAF[AWS WAF<br/>DDoS + bot protection]
            ALB[Application Load Balancer<br/>TLS termination, routing]
        end

        subgraph "EKS Cluster"
            subgraph "API Pods (Auto-scaling)"
                APIPod1[Phoenix API Pod 1]
                APIPod2[Phoenix API Pod 2]
                APIPodN[Phoenix API Pod N]
            end

            subgraph "Worker Pods"
                ObanPod1[Oban Worker Pod 1]
                ObanPod2[Oban Worker Pod 2]
            end

            subgraph "Frontend Pods"
                WebPod[Next.js Web Pod<br/>SSR]
                BOPod[Next.js Backoffice Pod<br/>SSR]
            end

            subgraph "Search Pods"
                MeiliPod[(Meilisearch Pod<br/>EBS volume)]
            end
        end

        subgraph "Managed Data Services"
            RDS[(Amazon RDS<br/>PostgreSQL 16<br/>Multi-AZ, read replicas)]
            ElastiCache[(Amazon ElastiCache<br/>Redis 7<br/>Cluster mode)]
            S3Bucket[(Amazon S3<br/>Media storage<br/>Lifecycle policies)]
        end

        subgraph "Observability"
            PromAWS[Prometheus<br/>Amazon Managed]
            GrafanaAWS[Grafana<br/>Amazon Managed]
            JaegerAWS[Jaeger / X-Ray<br/>Distributed tracing]
            CloudWatch[CloudWatch<br/>Logs + Alarms]
        end

        subgraph "Supporting Services"
            SES[Amazon SES<br/>Transactional email]
            SecretsManager[Secrets Manager<br/>Credentials rotation]
            ECR[ECR<br/>Container registry]
        end
    end

    %% External
    Stripe[Stripe API]
    TwilioAWS[Twilio SMS]

    %% Flow
    Users --> CDN
    CDN --> WAF
    WAF --> ALB

    ALB -->|/api, /graphql| APIPod1
    ALB -->|/api, /graphql| APIPod2
    ALB -->|/api, /graphql| APIPodN
    ALB -->|zeny.es| WebPod
    ALB -->|backoffice.zeny.es| BOPod

    APIPod1 --> RDS
    APIPod1 --> ElastiCache
    APIPod1 --> MeiliPod
    APIPod1 --> S3Bucket
    APIPod2 --> RDS
    APIPod2 --> ElastiCache
    APIPodN --> RDS

    ObanPod1 --> RDS
    ObanPod1 --> SES
    ObanPod1 --> TwilioAWS
    ObanPod2 --> RDS

    APIPod1 --> Stripe
    APIPod1 -.->|traces| JaegerAWS
    APIPod1 -.->|metrics| PromAWS
    PromAWS --> GrafanaAWS
    APIPod1 -.->|logs| CloudWatch

    WebPod -->|GraphQL| APIPod1
    BOPod -->|GraphQL| APIPod1

    classDef internet fill:#08427B,color:#fff,stroke:#052E56
    classDef edge fill:#F5A623,color:#000,stroke:#C4841D
    classDef pod fill:#438DD5,color:#fff,stroke:#2E6295
    classDef managed fill:#2D882D,color:#fff,stroke:#1E5C1E
    classDef observability fill:#85BBF0,color:#000,stroke:#5D99C6
    classDef support fill:#999999,color:#fff,stroke:#6B6B6B

    class Users internet
    class CDN,WAF,ALB edge
    class APIPod1,APIPod2,APIPodN,ObanPod1,ObanPod2,WebPod,BOPod,MeiliPod pod
    class RDS,ElastiCache,S3Bucket managed
    class PromAWS,GrafanaAWS,JaegerAWS,CloudWatch observability
    class SES,SecretsManager,ECR,Stripe,TwilioAWS support
```

---

## Diagram Summary

| Diagram              | Level   | Purpose                                          |
| -------------------- | ------- | ------------------------------------------------ |
| System Context | C4 L1 | Shows ZENY boundaries and external actors/services |
| Container | C4 L2 | Shows all deployable units and their interactions |
| Component (API) | C4 L3 | Shows internal structure of the Phoenix API |
| Deployment — Local | Infra | Docker Compose setup for development |
| Deployment — NAS | Infra | Self-hosted on NAS with Caddy reverse proxy |
| Deployment — AWS | Infra | Production-grade EKS with managed services |

---

## Notes

- All client-to-API communication uses HTTPS (TLS 1.2+).
- GraphQL is the primary API protocol; REST is used only for webhooks and scanner endpoints.
- Phoenix Channels (WebSocket) provide real-time updates for scanner revocation and dashboard events.
- Oban workers run in the same BEAM VM locally but scale to separate pods in production.
- The scanner app supports offline mode with encrypted local hash caches (AES-256-GCM).
