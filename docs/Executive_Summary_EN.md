# ZENY — English Executive Summary

## 1. Executive Summary

ZENY is a multi-tenant SaaS ticketing platform for live events that solves three critical problems in the industry: ticket fraud through static QR duplication, unreliable offline validation at venues with poor connectivity, and fragmented user experiences across existing platforms.

The platform's core innovation is a TOTP-based ticket system (RFC 6238) where each ticket contains a cryptographic secret that generates dynamic QR codes rotating every 30 seconds, making duplication technically impossible. The scanner application validates tickets offline using an AES-256-GCM encrypted cache with sub-50ms decision times, synchronizing with the server when connectivity is restored. Ticket revocations propagate to all connected scanners in under 1 second via Phoenix Channels (WebSocket).

The architecture follows a monorepo structure managed by Nx, with an Elixir/Phoenix backend exposing GraphQL (Absinthe) for client applications and REST endpoints for scanner operations and payment webhooks. Frontend surfaces include a unified Next.js web platform with public, dashboard, and `/backoffice/*` routes, an Expo/React Native consumer mobile app, and an Expo/React Native manager/scanner mobile app. The data layer combines PostgreSQL 16 for transactional storage, Redis 7 for caching and rate limiting, and Meilisearch for full-text event search with sub-100ms response times.

The system is designed for 50,000 concurrent users during peak ticket drops, with API responses under 300ms at p99. The test suite comprises 1,235 tests (70 property-based + 1,165 unit/integration), with zero failures. Security follows OWASP Top 10 compliance with JWT RS256 authentication, company-scoped RBAC, and comprehensive audit logging.

Deployment flexibility spans three environments: local development with Docker Compose, self-hosted on consumer NAS hardware with Caddy reverse proxy and auto-SSL, and production on AWS with EKS (Kubernetes), RDS Multi-AZ, ElastiCache, and CloudFront CDN with horizontal auto-scaling (3–20 pods).

---

## 2. Technical Glossary (ES/EN)

| Término (ES) | Term (EN) | Definition |
|---|---|---|
| TOTP (Contraseña de un solo uso basada en tiempo) | TOTP (Time-based One-Time Password) | Algorithm (RFC 6238) that generates short-lived codes from a shared secret and the current time. Used in ZENY for dynamic ticket QR codes that rotate every 30 seconds. |
| HMAC (Código de autenticación de mensajes basado en hash) | HMAC (Hash-based Message Authentication Code) | Cryptographic construction that combines a secret key with a hash function to produce a message authentication code. Used in TOTP generation and webhook signature verification. |
| AES-256-GCM (Cifrado autenticado) | AES-256-GCM (Authenticated Encryption) | Symmetric encryption algorithm providing both confidentiality and integrity. Used to encrypt the scanner's offline ticket cache on-device. |
| JWT (Token web JSON) | JWT (JSON Web Token) | Compact, URL-safe token format for securely transmitting claims between parties. ZENY uses RS256-signed JWTs for API authentication. |
| OAuth2 (Autorización abierta) | OAuth2 (Open Authorization) | Authorization framework enabling third-party login. ZENY supports Google and Apple Sign-In via OAuth2 flows. |
| RBAC (Control de acceso basado en roles) | RBAC (Role-Based Access Control) | Authorization model where permissions are assigned to roles rather than individual users. ZENY implements global roles (SUPERADMIN, SUPPORT, USER) and company-scoped roles (COMPANY_ADMIN, MANAGER). |
| Multi-tenant (Multi-inquilino) | Multi-tenant | Architecture where a single software instance serves multiple organizations (tenants) with data isolation. Each company in ZENY is a tenant. |
| SaaS (Software como servicio) | SaaS (Software as a Service) | Cloud delivery model where software is hosted centrally and accessed via the internet on a subscription basis. |
| GraphQL | GraphQL | Query language for APIs that allows clients to request exactly the data they need. ZENY uses Absinthe (Elixir) as the GraphQL engine. |
| WebSocket | WebSocket | Full-duplex communication protocol over a single TCP connection. Used via Phoenix Channels for real-time ticket revocation propagation. |
| Monorepo (Repositorio único) | Monorepo | Software development strategy where multiple projects are stored in a single repository. ZENY uses Nx to manage apps and shared packages. |
| CI/CD (Integración y despliegue continuos) | CI/CD (Continuous Integration / Continuous Deployment) | Practice of automating build, test, and deployment pipelines. ZENY uses GitHub Actions for CI/CD workflows. |
| HPA (Autoescalado horizontal de pods) | HPA (Horizontal Pod Autoscaler) | Kubernetes resource that automatically scales pod replicas based on CPU/memory metrics. ZENY scales API pods from 3 to 20. |
| IaC (Infraestructura como código) | IaC (Infrastructure as Code) | Practice of managing infrastructure through declarative configuration files. ZENY uses Terraform for AWS provisioning. |
| Property-based testing (Pruebas basadas en propiedades) | Property-based testing | Testing methodology that verifies universal properties hold across randomly generated inputs rather than specific examples. ZENY uses StreamData (Elixir). |
| E2E (Pruebas de extremo a extremo) | E2E (End-to-End testing) | Testing that validates complete user workflows through the full application stack. ZENY uses Playwright for web E2E tests. |
| Cobertura de código | Code coverage | Metric measuring the percentage of source code executed during testing. ZENY targets ≥80% overall, ≥90% for critical paths. |
| Offline-first (Primero sin conexión) | Offline-first | Design approach where the application functions without network connectivity, syncing when connection is available. The scanner app operates offline-first. |
| Caché (Memoria intermedia) | Cache | Temporary data store for frequently accessed information to reduce latency. ZENY uses Redis for server-side caching and encrypted SQLite for scanner offline cache. |
| Rate limiting (Limitación de tasa) | Rate limiting | Technique to control the number of requests a client can make within a time window. ZENY uses Hammer + Redis for distributed rate limiting. |
| Phoenix Channels (Canales Phoenix) | Phoenix Channels | Real-time communication layer built on WebSockets in the Phoenix framework. Used for scanner revocation broadcasts with <1s latency. |
| Ecto | Ecto | Elixir database toolkit providing schemas, changesets, queries, and migrations for PostgreSQL interaction. |
| Absinthe | Absinthe | Elixir library implementing the GraphQL specification. Powers ZENY's API schema, resolvers, and middleware pipeline. |
| Oban | Oban | Elixir job processing library backed by PostgreSQL. Handles background tasks: emails, SMS, image processing, search indexing, webhooks. |
| Degradación graceful | Graceful degradation | System design principle where functionality degrades smoothly when dependencies fail rather than crashing entirely. |
| Idempotencia | Idempotency | Property where repeating an operation produces the same result. ZENY uses Redis-backed idempotency keys for mutations and webhooks. |

---

## 3. English Labels for C4 Diagrams

### 3.1 Context Diagram (C4 Level 1)

| Spanish Label | English Label |
|---|---|
| Sistema ZENY — Diagrama de Contexto (C4 Level 1) | ZENY System — Context Diagram (C4 Level 1) |
| Consumidor | Consumer |
| Usuario final que busca eventos, compra entradas y las presenta en el acceso | End user who browses events, purchases tickets, and presents them at entry |
| Gestor / Escáner | Manager / Scanner |
| Empleado de la empresa organizadora que gestiona eventos y valida entradas en el punto de acceso | Employee of the organizing company who manages events and validates tickets at the access point |
| Administrador | Administrator |
| Operador de la plataforma con acceso al backoffice para supervisión global | Platform operator with backoffice access for global supervision |
| Plataforma SaaS de ticketing para eventos en vivo con validación resistente al fraude mediante TOTP | SaaS ticketing platform for live events with fraud-resistant validation via TOTP |
| Procesamiento de pagos: PaymentIntents, webhooks de confirmación y reembolsos | Payment processing: PaymentIntents, confirmation webhooks, and refunds |
| Envío de SMS para verificación OTP y notificaciones transaccionales | SMS delivery for OTP verification and transactional notifications |
| Almacenamiento de objetos para avatares, logos, imágenes de eventos y exports | Object storage for avatars, logos, event images, and data exports |
| Motor de búsqueda full-text con tolerancia a errores tipográficos y respuesta <100ms | Full-text search engine with typo tolerance and <100ms response |
| Envío de emails transaccionales: bienvenida, reset de contraseña, invitaciones, confirmaciones | Transactional email delivery: welcome, password reset, invitations, confirmations |
| Busca eventos, compra entradas, presenta QR dinámico | Browses events, purchases tickets, presents dynamic QR |
| Gestiona eventos, escanea entradas (online/offline) | Manages events, scans tickets (online/offline) |
| Supervisa usuarios, empresas, auditoría | Supervises users, companies, audit logs |
| Crea PaymentIntents, recibe webhooks | Creates PaymentIntents, receives webhooks |
| Envía SMS OTP y notificaciones | Sends OTP SMS and notifications |
| Almacena y recupera archivos | Stores and retrieves files |
| Indexa y busca eventos | Indexes and searches events |
| Envía emails transaccionales | Sends transactional emails |

### 3.2 Container Diagram (C4 Level 2)

| Spanish Label | English Label |
|---|---|
| Sistema ZENY — Diagrama de Contenedores (C4 Level 2) | ZENY System — Container Diagram (C4 Level 2) |
| Backend principal: GraphQL (Absinthe) para clientes + REST para escáner y webhooks de pago. Incluye Oban para procesamiento en background. | Main backend: GraphQL (Absinthe) for clients + REST for scanner and payment webhooks. Includes Oban for background processing. |
| Sitio público (SEO, búsqueda de eventos) + dashboard de gestión para organizadores | Public site (SEO, event search) + management dashboard for organizers |
| Panel de administración para operadores de la plataforma (SUPERADMIN, SUPPORT) | Administration panel for platform operators (SUPERADMIN, SUPPORT) |
| App móvil del consumidor: descubrimiento de eventos, compra de entradas, presentación de QR TOTP | Consumer mobile app: event discovery, ticket purchase, TOTP QR presentation |
| App móvil del gestor: administración de eventos + escáner con modo offline y caché cifrada | Manager mobile app: event administration + scanner with offline mode and encrypted cache |
| Base de datos principal: usuarios, empresas, eventos, tickets, audit logs. ACID, JSONB, GIN indexes. | Primary database: users, companies, events, tickets, audit logs. ACID, JSONB, GIN indexes. |
| Caché de consultas, sesiones, rate limiting, locks distribuidos, coordinación de colas Oban | Query cache, sessions, rate limiting, distributed locks, Oban queue coordination |
| Índice de búsqueda full-text de eventos con tolerancia a typos y filtrado por facetas | Full-text event search index with typo tolerance and faceted filtering |
| Almacenamiento de archivos: avatares, logos, imágenes de eventos, exports de datos | File storage: avatars, logos, event images, data exports |
| Navega eventos, compra entradas | Browses events, purchases tickets |
| Busca eventos, compra, presenta QR | Searches events, purchases, presents QR |
| Gestiona eventos, escanea entradas | Manages events, scans tickets |
| Supervisa plataforma | Supervises platform |
| Queries y mutations | Queries and mutations |
| Queries y mutations admin | Admin queries and mutations |
| Lee y escribe datos | Reads and writes data |
| Caché, sesiones, rate limits | Cache, sessions, rate limits |
| Indexa y busca eventos | Indexes and searches events |
| Almacena archivos | Stores files |

### 3.3 Component Diagram (C4 Level 3 — API)

| Spanish Label | English Label |
|---|---|
| API (Elixir/Phoenix) — Diagrama de Componentes (C4 Level 3) | API (Elixir/Phoenix) — Component Diagram (C4 Level 3) |
| Enruta peticiones HTTP a los pipelines GraphQL y REST según path y método | Routes HTTP requests to GraphQL and REST pipelines by path and method |
| Schema, resolvers, types, mutations. Pipeline con middleware de auth, rate limiting y complejidad | Schema, resolvers, types, mutations. Pipeline with auth, rate limiting, and complexity middleware |
| Endpoints dedicados para activación, verificación y sincronización del escáner | Dedicated endpoints for scanner activation, verification, and synchronization |
| Verificación JWT RS256, inyección de current_user, enforcement de roles por empresa | JWT RS256 verification, current_user injection, company-scoped role enforcement |
| Registro, perfiles, preferencias, eliminación de cuenta, export de datos | Registration, profiles, preferences, account deletion, data export |
| CRUD de empresas, invitaciones de managers, gestión de roles por empresa | Company CRUD, manager invitations, company-scoped role management |
| CRUD de eventos, visibilidad, publicación, archivado, indexación en búsqueda | Event CRUD, visibility, publishing, archiving, search indexing |
| Tipos de ticket, órdenes de compra, generación de tickets TOTP, validación, revocación | Ticket types, purchase orders, TOTP ticket generation, validation, revocation |
| Indexación y búsqueda full-text de eventos con fallback a base de datos | Full-text event indexing and search with database fallback |
| Workers para email, SMS, procesamiento de imágenes, sync de búsqueda, limpieza de sesiones, webhooks | Workers for email, SMS, image processing, search sync, session cleanup, webhooks |
| Canal scanner:EVENT_ID para propagación de revocaciones en tiempo real (<1s) | scanner:EVENT_ID channel for real-time revocation propagation (<1s) |
| Creación de PaymentIntents, verificación de webhooks con firma HMAC | PaymentIntent creation, webhook verification with HMAC signature |
| Envío de SMS OTP y notificaciones transaccionales | OTP SMS delivery and transactional notifications |
| Upload/download de archivos, generación de variantes de imagen, signed URLs | File upload/download, image variant generation, signed URLs |
| Indexación, eliminación y búsqueda de documentos en Meilisearch | Document indexing, deletion, and search in Meilisearch |
| Peticiones /graphql | /graphql requests |
| Peticiones /api/scanner/* | /api/scanner/* requests |
| Pipeline de autenticación | Authentication pipeline |
| Verificación de scanner token | Scanner token verification |
| Resolvers de usuario | User resolvers |
| Resolvers de empresa | Company resolvers |
| Resolvers de evento | Event resolvers |
| Resolvers de ticket | Ticket resolvers |
| Resolver de búsqueda | Search resolver |
| Verificación y sync | Verification and sync |
| Broadcast de revocación | Revocation broadcast |
| Encola indexación | Enqueues indexing |
| Encola emails, exports | Enqueues emails, exports |
| Procesa webhooks de pago | Processes payment webhooks |
| Envía SMS | Sends SMS |
| Procesa imágenes | Processes images |
| Sincroniza índice | Synchronizes index |

### 3.4 Deployment Diagram

| Spanish Label | English Label |
|---|---|
| Entorno Local (Desarrollo) | Local Environment (Development) |
| Entorno NAS (Self-hosted) | NAS Environment (Self-hosted) |
| Entorno AWS (Producción) | AWS Environment (Production) |
| Reverse Proxy / Auto-SSL (Let's Encrypt) | Reverse Proxy / Auto-SSL (Let's Encrypt) |
| Base de datos principal | Primary database |
| Persistent Volume | Persistent Volume |
| Memory-limited | Memory-limited |
| Archivos estáticos | Static files |
| API Pods (3-20) / HPA auto-scaling | API Pods (3-20) / HPA auto-scaling |
| Oban Worker Pods / Background processing | Oban Worker Pods / Background processing |
| Web Pods / Next.js standalone | Web Pods / Next.js standalone |
| Backoffice Pods / Next.js standalone | Backoffice Pods / Next.js standalone |
| Multi-AZ + 2 Read Replicas | Multi-AZ + 2 Read Replicas |
| 3 nodes, auto-failover | 3 nodes, auto-failover |
