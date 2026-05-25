# Empleabilidad — ZENY Platform

---

## 1. Actualización del CV Técnico

El desarrollo de ZENY demuestra competencia práctica en un stack tecnológico moderno y demandado en el mercado laboral. A continuación se detallan las habilidades técnicas que pueden incorporarse directamente al currículum vitae.

### 1.1 Lenguajes y Frameworks

| Categoría | Tecnologías |
|-----------|-------------|
| Backend | Elixir, Phoenix, Ecto, Absinthe (GraphQL), Oban |
| Frontend Web | TypeScript, React, Next.js 14+ (App Router), Tailwind CSS, shadcn/ui |
| Mobile | React Native, Expo SDK 52, Expo Router v4 |
| API | GraphQL (Absinthe), REST (webhooks, scanner endpoints) |

### 1.2 Bases de Datos y Almacenamiento

| Tecnología | Uso en ZENY |
|------------|-------------|
| PostgreSQL | Base de datos transaccional principal (tickets, pagos, usuarios) |
| Redis | Caché, sesiones, rate-limiting, locks distribuidos |
| Meilisearch | Motor de búsqueda full-text para eventos |
| S3 (compatible) | Almacenamiento de archivos (avatares, logos) |

### 1.3 Infraestructura y DevOps

| Tecnología | Aplicación |
|------------|------------|
| Docker | Contenedorización multi-stage para todos los servicios |
| Kubernetes | Orquestación con HPA, PDB, blue-green deployments |
| Terraform | Infrastructure-as-Code para AWS (VPC, EKS, RDS, ElastiCache, S3) |
| GitHub Actions | CI/CD pipelines para API, web unificada y mobile |
| Prometheus + Grafana | Monitorización, alertas y dashboards de rendimiento |
| Jaeger | Distributed tracing (OpenTelemetry) |

### 1.4 Metodologías

| Metodología | Evidencia en ZENY |
|-------------|-------------------|
| Desarrollo ágil | 20 fases iterativas, entrega incremental |
| Spec-driven development | Requisitos → Diseño → Tareas → Implementación → Verificación |
| Property-based testing | 70 tests de propiedades (StreamData) + 1.165 unit/integration |
| TDD/BDD | Tests escritos junto al código, cobertura ≥80 % |
| Code review | Credo --strict, ESLint, análisis estático continuo |

### 1.5 Seguridad

| Competencia | Implementación |
|-------------|----------------|
| OWASP Top 10 | Validación de entrada, sanitización, CSP, CSRF, HSTS |
| Autenticación | JWT RS256, OAuth2 (Google, Apple), OTP por SMS, 2FA (TOTP + backup codes) |
| Cifrado | AES-256-GCM para caché offline del scanner |
| Criptografía | TOTP/HMAC-SHA1 para validación de tickets (RFC 4226/6238) |
| Rate limiting | Hammer + Redis, lockout por IP y por usuario |
| Auditoría | Logs inmutables para todas las operaciones sensibles |

### 1.6 Arquitectura

| Patrón | Aplicación en ZENY |
|--------|-------------------|
| Servicios desplegables | API, web unificada, mobile-user y mobile-manager con responsabilidades separadas |
| Multi-tenant SaaS | Modelo RBAC por empresa con roles globales y de compañía |
| Event-driven | Phoenix Channels para revocación en tiempo real (<1s), webhooks de pago |
| Offline-first | Scanner con caché criptográfica local y sincronización diferida |
| Monorepo | Nx workspace con paquetes compartidos (types, ui, api-client, totp, config) |

---

## 2. Actualización del Perfil LinkedIn

### 2.1 Descripción del Proyecto

> Built a full-stack SaaS ticketing platform with fraud-resistant TOTP validation, offline scanner, and multi-tenant architecture.

Versión en español para el perfil:

> Diseñé y desarrollé una plataforma SaaS de ticketing para eventos en vivo con validación criptográfica resistente a fraude, escáner offline y arquitectura multi-tenant. Stack: Elixir/Phoenix, Next.js, React Native/Expo, PostgreSQL, Redis, Docker, Kubernetes, Terraform.

### 2.2 Logros Clave para Destacar

| Logro | Métrica |
|-------|---------|
| Suite de tests automatizados | 1.235 tests (70 property + 1.165 unit/integration), cobertura ≥80 % |
| Diseño para alta concurrencia | Arquitectura preparada para 50.000 usuarios simultáneos |
| Validación criptográfica de tickets | TOTP/HMAC-SHA1 con caché cifrada AES-256-GCM |
| Despliegue multi-entorno | Local (Docker Compose), NAS (Caddy + contenedores), AWS (EKS + Terraform) |
| Infraestructura como código | Terraform completo: VPC, EKS, RDS Multi-AZ, ElastiCache, S3 + CloudFront |
| Rendimiento | API <300ms p99, búsqueda <100ms, validación offline <50ms |
| Gestión de proyecto | 20 fases, 540+ tareas, spec-driven development |

### 2.3 Palabras Clave para el Perfil

Para maximizar la visibilidad en búsquedas de reclutadores:

- Elixir, Phoenix, Erlang/OTP, BEAM
- TypeScript, React, Next.js, React Native, Expo
- GraphQL, Absinthe, Apollo Client
- PostgreSQL, Redis, Meilisearch
- Docker, Kubernetes, Terraform, AWS, CI/CD
- Microservices, Event-driven, Multi-tenant, SaaS
- OWASP, JWT, OAuth2, 2FA, Cryptography
- Property-based testing, TDD, Agile
- Prometheus, Grafana, OpenTelemetry, Jaeger

---

## 3. Competencias Adquiridas

La siguiente tabla mapea cada competencia con la evidencia concreta dentro del proyecto ZENY:

| Competencia | Tecnologías | Evidencia en ZENY |
|-------------|-------------|-------------------|
| Desarrollo backend | Elixir, Phoenix, Ecto, Absinthe | API completa con 11 fases: auth, RBAC, tickets, pagos, webhooks, búsqueda, jobs en segundo plano |
| Desarrollo frontend | Next.js, React, TypeScript, Tailwind | Web pública + backoffice administrativo con SSR, Apollo Client, E2E tests (27/27) |
| Desarrollo mobile | React Native, Expo, Expo Router | Dos apps nativas (consumidor + manager) con auth, navegación, scanner offline |
| Diseño de bases de datos | PostgreSQL, Redis, Meilisearch | Modelo relacional normalizado, caché con TTL, índices de búsqueda full-text |
| Ingeniería de seguridad | JWT, OAuth2, 2FA, AES-256-GCM, OWASP | Autenticación multi-factor, cifrado de caché, rate limiting, auditoría, CSP/CSRF/HSTS |
| DevOps e infraestructura | Docker, Kubernetes, Terraform, GitHub Actions | Dockerfiles multi-stage, manifiestos K8s con HPA, IaC completo para AWS, pipelines CI/CD |
| Testing y calidad | Property-based, unit, integration, E2E | 1.235 tests, Playwright E2E, StreamData properties, Credo strict, cobertura ≥80 % |
| Gestión de proyectos | Spec-driven, fases iterativas | 20 fases planificadas, 540+ tareas, requisitos formales, diseño técnico previo a implementación |
| Redacción técnica | Markdown, documentación estructurada | TFG completo, manuales de usuario y técnico, guías de despliegue, documentación de API |

### 3.1 Competencias Transversales

Además de las competencias técnicas, el proyecto desarrolla habilidades transversales valoradas en el mercado:

| Competencia transversal | Evidencia |
|-------------------------|-----------|
| Resolución de problemas complejos | Diseño de validación offline criptográfica sin conexión a internet |
| Toma de decisiones técnicas | Selección justificada de stack (documentada en STACK.md) |
| Aprendizaje autónomo | Adopción de Elixir/Phoenix y property-based testing desde cero |
| Comunicación técnica | Documentación exhaustiva, diagramas de arquitectura, manual de usuario |
| Planificación y organización | Roadmap de 20 fases con dependencias, estimaciones y verificación |
| Pensamiento sistémico | Arquitectura distribuida con degradación graceful y recuperación ante fallos |

---

## 4. Perfiles Profesionales Objetivo

Las competencias adquiridas con ZENY habilitan para los siguientes roles profesionales:

| Rol | Relevancia de ZENY |
|-----|-------------------|
| Backend Developer (Elixir/Erlang) | API completa en Phoenix, concurrencia, OTP patterns |
| Full-Stack Developer | Backend + frontend web + mobile en un solo proyecto |
| DevOps / SRE Engineer | Docker, K8s, Terraform, CI/CD, monitoring, alerting |
| Mobile Developer (React Native) | Dos apps nativas con Expo, offline-first, criptografía |
| Security Engineer | OWASP, cifrado, auth multi-factor, auditoría |
| Platform Engineer | Multi-tenant SaaS, infraestructura como código, escalabilidad |
| Software Architect | Decisiones de arquitectura documentadas, trade-offs justificados |

---

## 5. Certificaciones Recomendadas

Basándose en las competencias demostradas, las siguientes certificaciones complementarían el perfil:

| Certificación | Relación con ZENY |
|---------------|-------------------|
| AWS Solutions Architect Associate | Terraform IaC ya implementado para AWS |
| Certified Kubernetes Administrator (CKA) | Manifiestos K8s completos con HPA y PDB |
| OWASP Web Security Testing Guide | Seguridad implementada según OWASP Top 10 |
| HashiCorp Terraform Associate | Módulos Terraform para VPC, EKS, RDS, ElastiCache |

---

*Documento generado como parte del Trabajo de Fin de Grado — ZENY Platform, Junio 2025.*
