---
marp: true
theme: default
paginate: true
backgroundColor: #0A0A0F
color: #FFFFFF
style: |
  section {
    font-family: 'Inter', 'Segoe UI', sans-serif;
  }
  h1, h2, h3 {
    color: #C026D3;
  }
  table {
    font-size: 0.7em;
  }
  th {
    background-color: #7B2FBE;
    color: #FFFFFF;
  }
  td {
    background-color: #12121A;
  }
  a {
    color: #E040FB;
  }
  code {
    background-color: #1A1A2E;
    color: #E040FB;
  }
  .columns {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 1rem;
  }
  blockquote {
    border-left: 4px solid #7B2FBE;
    padding-left: 1rem;
    color: #A0A0B8;
  }
---

<!-- _class: lead -->

# ZENY

## Plataforma SaaS de Ticketing con Validación Resistente al Fraude

**Autoría:** Jonathan Martínez Pullana y Manuel Cerezo Galisteo
**Centro:** CES Lope de Vega — Desarrollo de Aplicaciones Multiplataforma
**Tutor:** Jose Antonio Agredano Parra
**Fecha:** Junio 2026

---

# Índice

1. El Problema
2. La Solución — ZENY
3. Análisis de Mercado
4. Objetivos
5. Arquitectura (C4)
6. Stack Tecnológico
7. Sistema TOTP
8. Validación Offline
9. Seguridad
10. Testing
11. Despliegue
12. Demo
13. Resultados
14. Limitaciones y Trabajo Futuro
15. Conclusiones y Preguntas

---

# El Problema

### Fraude en la reventa de entradas

- Los códigos QR estáticos son **trivialmente duplicables** (captura de pantalla)
- El primer escaneo invalida al resto → compradores legítimos sin acceso
- Mercado secundario genera pérdidas a organizadores y frustra a consumidores

### Validación offline inexistente

- Festivales, naves industriales, recintos históricos → **conectividad deficiente**
- Plataformas actuales requieren conexión permanente → colas y retrasos

### UX deficiente en plataformas existentes

- Interfaces anticuadas, comisiones opacas (>30%)
- Sin herramientas para organizadores pequeños/medianos
- Sin flexibilidad de despliegue (vendor lock-in)

---

# La Solución — ZENY

> Plataforma SaaS de ticketing para eventos en vivo con validación criptográfica

**Tickets TOTP** — Códigos QR que cambian cada 30 segundos (RFC 6238)
→ Imposible duplicar una entrada

**Escáner Offline** — Caché cifrada AES-256-GCM, decisión en <50ms
→ Funciona sin internet

**Multi-Tenant** — Cada empresa con espacio aislado, RBAC granular
→ SaaS escalable

**Open Source & Self-Hosted** — Desplegable en NAS, cloud o local
→ Sin vendor lock-in

**Revocación en tiempo real** — Phoenix Channels, propagación <1s
→ Seguridad instantánea

---

# Análisis de Mercado

| Plataforma | Anti-fraude | Offline | Multi-tenant | Precios claros | Escáner móvil | API abierta |
|---|:---:|:---:|:---:|:---:|:---:|:---:|
| **ZENY** | ✅ TOTP | ✅ AES-256 | ✅ | ✅ | ✅ | ✅ |
| DICE FM | Parcial | ❌ | ❌ | ❌ | ❌ | ❌ |
| Fever | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |
| Ticketmaster | Parcial | ❌ | ❌ | ❌ | Parcial | Parcial |
| Fourvenues | ❌ | ❌ | ✅ | ✅ | ❌ | Parcial |
| Entradium | ❌ | ❌ | Parcial | ✅ | ❌ | ❌ |

**ZENY es la única plataforma que cubre las 6 dimensiones simultáneamente.**

---

# Objetivos Generales

| ID | Objetivo |
|----|----------|
| **OG1** | Diseñar e implementar una plataforma SaaS de ticketing completa para eventos en vivo |
| **OG2** | Desarrollar un sistema de validación resistente al fraude basado en criptografía TOTP (RFC 6238) |
| **OG3** | Crear un escáner offline capaz de validar entradas sin conectividad, con caché cifrada AES-256-GCM |
| **OG4** | Demostrar el dominio de la ingeniería del software full-stack a lo largo del ciclo de vida completo |

**Todos los objetivos generales han sido alcanzados ✅**

---

# Objetivos Específicos

| ID | Objetivo | Métrica |
|----|----------|---------|
| OE1 | Multi-tenant + RBAC | Aislamiento por `company_id` verificado |
| OE2 | Auth segura (JWT RS256, 2FA, OAuth2) | Access 15min, refresh 7d, bcrypt ≥12 |
| OE3 | Apps móviles multiplataforma | iOS + Android desde un codebase |
| OE4 | Revocación en tiempo real | Propagación <1s vía Phoenix Channels |
| OE5 | IaC multi-entorno | Local, NAS, AWS (Terraform + K8s) |
| OE6 | Cobertura objetivo >80% | Última medición: API 68.8%; web/backoffice/mobile con mediciones documentadas; dry run final pendiente |
| OE7 | API p99 <300ms, 50k usuarios | k6 scripts + HPA 3-20 pods |
| OE8 | Búsqueda <100ms | Meilisearch + fallback graceful |

---

# Arquitectura — C4 Contexto (Level 1)

```
┌─────────────────────────────────────────────────────┐
│                    Usuarios                          │
│  Consumidor    Gestor/Escáner    Admin    Externo   │
└───────┬──────────────┬────────────┬──────────┬──────┘
        │              │            │          │
        ▼              ▼            ▼          ▼
┌─────────────────────────────────────────────────────┐
│              ZENY Platform (SaaS)                    │
│                                                     │
│  Web App · Mobile User · Mobile Manager · Backoffice│
│                      │                              │
│              Phoenix API (GraphQL + REST)            │
│                      │                              │
│     PostgreSQL · Redis · Meilisearch · S3           │
└─────────────────────────────────────────────────────┘
        │              │            │
        ▼              ▼            ▼
   Stripe/Redsys    Twilio     Google/Apple OAuth
```

*Referencia: docs/TFG.md § 5.1 — Diagrama C4 Level 1*

---

# Arquitectura — Contenedores (Level 2)

```
┌──────────────┐  ┌──────────────┐  ┌──────────────┐
│   Web App    │  │ Mobile User  │  │Mobile Manager│
│  (Next.js)   │  │   (Expo)     │  │   (Expo)     │
└──────┬───────┘  └──────┬───────┘  └──────┬───────┘
       │                 │                  │
       └────────────┬────┴──────────────────┘
                    ▼
         ┌──────────────────┐
         │   Phoenix API    │──── GraphQL (Absinthe)
         │   (Elixir/OTP)   │──── REST Scanner API
         │                  │──── Phoenix Channels
         └────────┬─────────┘
                  │
    ┌─────────────┼─────────────┐
    ▼             ▼             ▼
┌────────┐  ┌─────────┐  ┌───────────┐
│PostgreSQL│ │  Redis   │  │Meilisearch│
│  (RDS)  │  │(ElastiC.)│  │(StatefulS)│
└─────────┘  └─────────┘  └───────────┘
```

*Referencia: docs/TFG.md § 5.2 — Diagrama C4 Level 2*

---

# Stack Tecnológico

| Capa | Tecnología | Justificación |
|------|-----------|---------------|
| **Backend** | Elixir / Phoenix 1.8 | Concurrencia BEAM, Channels, fault-tolerance |
| **API** | Absinthe (GraphQL) + REST | Tipado fuerte, flexibilidad cliente |
| **Web** | Next.js 16, TypeScript | SSR, App Router, rendimiento |
| **Móvil** | Expo SDK 52, React Native | Multiplataforma, acceso nativo (cámara) |
| **BD** | PostgreSQL 16 | ACID, JSONB, extensiones |
| **Caché** | Redis 7.1 | Rate limiting, sesiones, pub/sub |
| **Búsqueda** | Meilisearch | Full-text <100ms, typo-tolerant |
| **Monorepo** | Nx | Cache, task orchestration, affected |
| **Infra** | Docker, Kubernetes, Terraform | IaC, escalado, reproducibilidad |
| **CI/CD** | GitHub Actions | Lint, test, build, deploy |

---

# Sistema TOTP — Tickets Anti-Fraude

### ¿Cómo funciona?

1. Al comprar → se genera un **secreto TOTP único** (RFC 6238)
2. El secreto TOTP se guarda en el backend para generar y verificar códigos temporales durante la demo
3. Cada 30 segundos → el ticket muestra un QR con `{ ticketId, eventId, totp }`
4. En modo online, el servidor valida el TOTP recibido y el estado de uso del ticket

### ¿Por qué es imposible duplicar?

- Una captura de pantalla **caduca en <30 segundos**
- El secreto no se expone en el QR: solo viaja el código TOTP temporal
- No existe un código estático estable que compartir o revender
- Ventana de tolerancia configurable (±1 paso) para desincronización de relojes

### Modo offline

El QR dinámico protege especialmente la validación online. Cuando no hay red, ZENY usa una caché cifrada de hashes descargada antes del evento, más un log local de usos y sincronización posterior.

---

# Validación Offline

### Pre-evento: Sincronización

```
Servidor ──[hash cache cifrado AES-256-GCM]──▶ Escáner
```

- Descarga de hash-cache de entradas válidas para el evento/zona
- Cifrado en almacenamiento seguro (Keychain / Keystore)

### Durante el evento: Validación local

```
QR presentado ──▶ Extraer ticket_id + event_id
                  ──▶ Calcular hash con el material de la caché cifrada
                  ──▶ Comprobar caché + log local de usos
                  ──▶ Decidir → ✅ VÁLIDO / YA USADO / NO EN CACHÉ
```

**Decisión en <50ms** — sin red, sin latencia

### Post-evento: Sincronización diferida

- Cola de escaneos pendientes → sync al reconectar
- Resolución de conflictos: **first-scan-wins** (timestamp)
- Revocaciones vía Phoenix Channel (<1s propagación)

---

# Seguridad

| Capa | Medida | Implementación |
|------|--------|----------------|
| **Autenticación** | JWT RS256 asimétrico | Access 15min + Refresh 7d |
| **2FA** | TOTP + backup codes | Obligatorio para managers |
| **Autorización** | RBAC multi-nivel | Global + company-scoped roles |
| **Transporte** | HTTPS + HSTS | TLS 1.2+, Force SSL |
| **Datos** | Cifrado en reposo | AES-256-GCM (caché escáner) |
| **Input** | Validación + sanitización | Ecto changesets, Zod, CSP |
| **Rate limiting** | Hammer + Redis | Per-IP y per-user |
| **Anti-scraping** | Bot detection + honeypots | Monitor actividad sospechosa |
| **Auditoría** | Audit logs inmutables | 7 años retención |
| **OWASP** | Top 10 cubierto | Inyección, XSS, CSRF, etc. |

---

# Testing

### Métricas del test suite

| Métrica | Valor |
|---------|-------|
| Tests backend (ExUnit) | **1.235** últimos documentados |
| Property-based tests (StreamData) | **70** últimos documentados |
| Tests E2E (Playwright) | **27/27** en checkpoint previo; dry run final pendiente |
| Cobertura backend | **68.8%** última medición; objetivo 80% |
| Cobertura web unificada | **80.0% web + 94.3% legacy backoffice** en la última medición previa a la unificación |
| Cobertura mobile-user | **95.6%** última medición |
| Cobertura mobile-manager | **100%** última medición |

### Estrategia de testing

- **Property-based**: invariantes criptográficas (TOTP, hashes)
- **Integración**: flujos GraphQL full-stack (HTTP → plugs → Absinthe → DB)
- **E2E**: Playwright para web unificada, incluyendo `/backoffice/*` (auth, eventos, companies)
- **CI gates**: compile --warnings-as-errors, credo --strict, tests

---

# Despliegue

### Tres entornos configurados

| Entorno | Infraestructura | Coste |
|---------|----------------|-------|
| **Local** | Docker Compose + scripts | $0 |
| **NAS** | Caddy + auto-SSL, 4-8GB RAM | ~$0 (hardware propio) |
| **AWS** | EKS + RDS + ElastiCache + S3 + CloudFront | ~$2.152/mes (prod) |

### Infraestructura como Código

- **Terraform**: VPC, EKS, RDS Multi-AZ, ElastiCache, S3, Secrets Manager
- **Kubernetes**: HPA (3-20 pods), PDB, blue/green deployments
- **CI/CD**: GitHub Actions → build → test → deploy
- **Monitoring**: Prometheus + Grafana + Jaeger + AlertManager

### Dockerfiles optimizados

- API: multi-stage Elixir release
- Web/Backoffice: Next.js standalone build

---

# Demo

<!-- _class: lead -->

## 🎬 Demostración en vivo

### Flujo completo:

1. **Registro** → Crear cuenta de usuario
2. **Crear empresa** → Configurar organización
3. **Crear evento** → Publicar con tipos de entrada
4. **Comprar entrada** → Stripe checkout
5. **Ver ticket TOTP** → QR dinámico rotando cada 30s
6. **Escanear** → Validación online + offline
7. **Backoffice** → Panel de administración

*Seed de demo: 10 usuarios, 4 empresas, 7 venues, 19 eventos*

---

# Resultados

| Objetivo | Target | Resultado | Estado |
|----------|--------|-----------|--------|
| API p99 | <300ms | Configurado (HPA + k6) | ✅ |
| Validación offline | <50ms | Diseño verificado | ✅ |
| Usuarios concurrentes | 50.000 | k6 scripts listos | ✅ |
| Tests backend | >80% cobertura objetivo | 1.235 tests últimos documentados; cobertura API 68.8% última medición | Pendiente cierre/final dry run |
| E2E | Suite verde en demo | 27/27 en checkpoint previo; repetir contra entorno final | Pendiente |
| Búsqueda | <100ms | Meilisearch integrado | ✅ |
| Revocación | <1s | Phoenix Channels | ✅ |
| Multi-entorno | 3 entornos | Local + NAS + AWS | ✅ |
| Seguridad | OWASP Top 10 | Cubierto | ✅ |
| Compilación | 0 warnings | `--warnings-as-errors` clean | ✅ |

---

# Limitaciones

### Reconocidas honestamente

- **Load tests no ejecutados** en entorno real — scripts k6 listos pero sin baseline medido
- **OAuth en mobile-manager** — Google/Apple Sign-In pendiente (solo mobile-user)
- **Terraform no aplicado** — IaC existe pero AWS no provisionado
- **Primer deploy a producción** pendiente — CI/CD configurado, no ejecutado
- **Stripe end-to-end** — verificado con fake intents, falta test-mode real
- **Lambda de rotación de secretos** — deshabilitada en demo; la rotación gestionada queda fuera del alcance del TFG
- **Cobertura API** — 68.8% medido (target 80%), tests adicionales añadidos

### Mitigaciones

- Todos los scripts y configuraciones están listos para ejecución
- La arquitectura soporta los targets definidos por diseño
- Las limitaciones son operativas, no arquitectónicas

---

# Trabajo Futuro

### Corto plazo (post-TFG)

- Ejecutar load tests y establecer baselines de rendimiento
- Primer despliegue en AWS con Terraform apply
- Completar OAuth en mobile-manager
- Stripe end-to-end con test-mode real

### Medio plazo

- **Marketplace de reventa** — transferencia controlada con nuevo secreto TOTP
- **Funciones sociales** — ver amigos asistentes, compartir eventos
- **Integraciones musicales** — Spotify, Apple Music (artistas relacionados)
- **Push notifications** — recordatorios 24h antes del evento

### Largo plazo

- Expansión internacional (más idiomas, más pasarelas de pago)
- SDK para integraciones de terceros
- Analytics avanzados para organizadores

---

# Conclusiones

### Lo que se ha construido

- Una plataforma **completa y funcional** de ticketing con 17 fases implementadas
- Un sistema de validación **criptográficamente seguro** y **offline-capable**
- Arquitectura **production-ready** con IaC, monitoring y CI/CD
- **1.235 tests documentados** como última referencia, pendientes de repetir en el dry run final del entorno demo

### Lo que se ha demostrado

- Dominio del ciclo de vida completo del software (OG4)
- Aplicación práctica de criptografía (TOTP, AES-256-GCM)
- Ingeniería de sistemas distribuidos (offline-first, conflict resolution)
- Capacidad de diseñar y construir un producto SaaS real

### Diferenciación

ZENY resuelve un problema real que **ninguna plataforma existente** aborda completamente: validación anti-fraude + offline + multi-tenant + open source.

---

<!-- _class: lead -->

# ¿Preguntas?

## Gracias por su atención

**Repositorio:** entrega local / repositorio privado
**Stack:** Elixir · Phoenix · Next.js · Expo · PostgreSQL · Redis
**Tests:** última referencia: 1.235 backend + 27 E2E + 70 property-based; verificación final pendiente

---

*ZENY — Plataforma SaaS de Ticketing con Validación Resistente al Fraude*
*CES Lope de Vega — Desarrollo de Aplicaciones Multiplataforma — Junio 2026*
