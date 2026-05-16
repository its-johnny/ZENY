# Informe Técnico — ZENY

> Capítulo técnico de la memoria del Trabajo Fin de Grado.
> Cubre justificación tecnológica, decisiones de arquitectura, modelo de seguridad y análisis de rendimiento.

---

## 1. Justificación Tecnológica

Esta sección fundamenta la elección de cada tecnología del stack de ZENY, evaluando alternativas y explicando por qué cada componente es el más adecuado para los requisitos del sistema.

### 1.1 Backend: Elixir + Phoenix

**Decisión:** Elixir 1.15+ sobre la BEAM VM con Phoenix 1.7+.

**Alternativas evaluadas:** Node.js (Express/Fastify), Go (Gin/Fiber), Python (Django/FastAPI), Java (Spring Boot).

**Justificación:**

- **Modelo de concurrencia:** La BEAM VM ejecuta procesos ligeros (≈2 KB cada uno) con planificación preemptiva. Esto permite manejar decenas de miles de conexiones simultáneas sin degradación, requisito crítico para picos de venta de entradas (50.000 usuarios concurrentes).
- **Tolerancia a fallos:** Los árboles de supervisión (OTP) reinician procesos fallidos de forma aislada. Un error en el procesamiento de un webhook no afecta a las validaciones de escáner en curso.
- **Tiempo real nativo:** Phoenix Channels proporciona WebSockets con presencia y difusión a canales, necesarios para la propagación de revocaciones de entradas en menos de 1 segundo al escáner.
- **Rendimiento predecible:** La recolección de basura por proceso elimina las pausas globales de GC que afectan a la JVM o a Node.js bajo carga sostenida.
- **Ecosistema maduro:** Ecto (acceso a datos con migraciones y validación), Oban (colas de trabajo persistentes con reintentos), Absinthe (GraphQL con suscripciones), Guardian (JWT).

**Desventajas aceptadas:** Ecosistema más reducido que Node.js o Java; curva de aprendizaje del paradigma funcional; menor disponibilidad de desarrolladores en el mercado.

### 1.2 API: GraphQL (Absinthe) + REST (webhooks)

**Decisión:** GraphQL como interfaz primaria para clientes; REST exclusivamente para webhooks de proveedores externos.

**Alternativas evaluadas:** REST puro, gRPC, tRPC.

**Justificación:**

- **Flexibilidad de consulta:** Las aplicaciones móvil y web tienen necesidades de datos distintas. GraphQL permite a cada cliente solicitar exactamente los campos necesarios, reduciendo el over-fetching en redes móviles.
- **Tipado fuerte:** El esquema GraphQL actúa como contrato entre frontend y backend. Con GraphQL Code Generator, los tipos TypeScript se generan automáticamente desde el esquema.
- **Paginación cursor:** Absinthe Relay proporciona conexiones con cursores opacos, evitando los problemas de consistencia de la paginación por offset.
- **REST para webhooks:** Los proveedores de pago (Stripe, Redsys, PayPal) envían notificaciones vía HTTP POST con firma HMAC. Mantener endpoints REST para estos casos evita forzar un protocolo inadecuado.

### 1.3 Monorepo: Nx

**Decisión:** Nx como gestor de monorepo para todas las aplicaciones y paquetes compartidos.

**Alternativas evaluadas:** Turborepo, Lerna, pnpm workspaces sin orquestador.

**Justificación:**

- **Caché de tareas:** Nx cachea resultados de build, test y lint. En CI, solo se ejecutan las tareas afectadas por los cambios, reduciendo tiempos de pipeline.
- **Grafo de dependencias:** Visualización clara de las relaciones entre `apps/api`, `apps/web`, `apps/mobile-user`, `apps/mobile-manager`, `apps/backoffice` y los paquetes compartidos.
- **Generadores:** Scaffolding consistente para nuevas aplicaciones y bibliotecas.
- **Soporte multi-lenguaje:** A diferencia de Turborepo, Nx soporta proyectos Elixir junto a TypeScript en el mismo workspace.

### 1.4 Frontend Web: Next.js 14+ (App Router)

**Decisión:** Next.js con App Router, TypeScript, TailwindCSS y shadcn/ui.

**Alternativas evaluadas:** Remix, Nuxt.js, SvelteKit, Astro.

**Justificación:**

- **SSR/ISR:** Renderizado del lado del servidor para SEO en páginas públicas de eventos; Incremental Static Regeneration para contenido semi-estático.
- **Server Components:** Reducción del JavaScript enviado al cliente para páginas de lectura.
- **Ecosistema React:** Compatibilidad directa con los paquetes compartidos (`@zeny/ui`, `@zeny/api-client`).
- **Route Groups:** Separación lógica de rutas `(auth)`, `(public)`, `(dashboard)` sin afectar la URL.

### 1.5 Mobile: Expo + React Native

**Decisión:** Expo SDK 52 con Expo Router para ambas aplicaciones móviles.

**Alternativas evaluadas:** Flutter, React Native CLI puro, nativo (Swift/Kotlin).

**Justificación:**

- **Código compartido:** TypeScript y paquetes `@zeny/*` reutilizados entre web y móvil.
- **EAS Build:** Compilación en la nube sin necesidad de máquinas macOS locales para iOS.
- **Expo Router:** Navegación basada en sistema de archivos, consistente con Next.js.
- **react-native-vision-camera:** Requerido para el escáner QR en condiciones de baja luminosidad (discotecas, conciertos). `expo-camera` no ofrece el control necesario sobre exposición y frame rate.

### 1.6 Base de Datos: PostgreSQL

**Decisión:** PostgreSQL 16 como base de datos primaria.

**Alternativas evaluadas:** MySQL, MongoDB, CockroachDB.

**Justificación:**

- **Integridad transaccional:** Las operaciones de compra de entradas requieren ACID estricto (decremento atómico de disponibilidad + creación de orden).
- **Tipos avanzados:** JSONB para preferencias y metadatos, arrays para tags, tipos geográficos para coordenadas de venues.
- **Índices GIN:** Búsqueda eficiente sobre arrays de tags sin necesidad de tablas de relación.
- **Ecto:** Integración nativa con el ORM de Elixir, migraciones versionadas y changesets para validación.
- **Escalabilidad:** Soporte para réplicas de lectura y particionamiento cuando el volumen lo requiera.

### 1.7 Caché y Sesiones: Redis

**Decisión:** Redis 7.x para caché, rate limiting, sesiones y coordinación distribuida.

**Alternativas evaluadas:** Memcached, Dragonfly, caché en memoria (ETS).

**Justificación:**

- **Rate limiting distribuido:** Múltiples instancias de la API comparten contadores de rate limit a través de Redis.
- **TTL nativo:** Expiración automática de tokens, sesiones y claves de idempotencia.
- **Estructuras de datos:** Sorted sets para leaderboards, hashes para sesiones, strings para caché simple.
- **Persistencia opcional:** AOF para recuperación tras reinicio sin pérdida de sesiones activas.

### 1.8 Búsqueda: Meilisearch

**Decisión:** Meilisearch como motor de búsqueda full-text.

**Alternativas evaluadas:** Elasticsearch, Algolia, PostgreSQL full-text search.

**Justificación:**

- **Latencia:** Respuestas de búsqueda en <50ms para el volumen esperado de eventos.
- **Tolerancia a errores tipográficos:** Búsqueda fuzzy nativa, crítica para nombres de artistas y venues.
- **Simplicidad operativa:** Binario único, sin cluster de JVM como Elasticsearch.
- **Coste:** Open source y auto-hospedable, sin costes por búsqueda como Algolia.
- **Degradación elegante:** Si Meilisearch no está disponible, el sistema cae a búsqueda por LIKE en PostgreSQL.

### 1.9 Pagos: Stripe (+ Redsys, PayPal)

**Decisión:** Stripe como proveedor principal con patrón adaptador para múltiples proveedores.

**Alternativas evaluadas:** Proveedor único, implementación directa de cada API.

**Justificación:**

- **Patrón adaptador:** Interfaz `PaymentProvider` con implementaciones por proveedor. Permite añadir Revolut Pay, Google Pay o Apple Pay sin modificar la lógica de negocio.
- **Stripe como primario:** API bien documentada, webhooks fiables, soporte para PaymentIntents con 3D Secure.
- **Redsys:** Requerido para el mercado español (tarjetas bancarias nacionales).
- **PayPal:** Cobertura para usuarios sin tarjeta bancaria.

---

## 2. Decisiones de Arquitectura (ADRs)

### ADR-001: JWT RS256 con rotación de refresh tokens

**Contexto:** El sistema necesita autenticación stateless para escalar horizontalmente sin sesiones compartidas en servidor, pero debe permitir revocación de acceso.

**Decisión:** Tokens de acceso JWT firmados con RS256 (15 minutos de vida) + refresh tokens opacos almacenados como hash en base de datos (7 días de vida). Rotación obligatoria: cada uso del refresh token genera un par nuevo e invalida el anterior.

**Consecuencias:**
- (+) Las instancias de la API validan tokens sin consultar la base de datos en cada petición.
- (+) La clave pública puede distribuirse a servicios que solo necesitan verificar tokens.
- (+) La rotación limita la ventana de exposición si un refresh token es comprometido.
- (−) La revocación inmediata de access tokens requiere una blacklist en Redis (consultada en cada petición).
- (−) Mayor complejidad en el flujo de refresh comparado con sesiones server-side.

### ADR-002: GraphQL con Absinthe como interfaz primaria

**Contexto:** Cuatro aplicaciones cliente (web, backoffice, mobile-user, mobile-manager) con necesidades de datos diferentes consumen la misma API.

**Decisión:** GraphQL como interfaz única para todas las operaciones CRUD y consultas. REST reservado exclusivamente para webhooks de proveedores externos y endpoints del escáner.

**Consecuencias:**
- (+) Cada cliente solicita exactamente los datos que necesita.
- (+) Esquema tipado genera automáticamente tipos TypeScript para los clientes.
- (+) Paginación cursor uniforme en todas las colecciones.
- (−) Mayor superficie de ataque: requiere límites de profundidad (10 niveles) y complejidad (200 puntos).
- (−) Caché HTTP más complejo que con REST (se resuelve con Apollo Client cache).

### ADR-003: Tickets TOTP para validación anti-fraude

**Contexto:** Los códigos QR estáticos pueden ser capturados por screenshot y reutilizados. Se necesita un mecanismo que invalide capturas de pantalla.

**Decisión:** Cada entrada contiene un secreto TOTP que genera un código rotativo cada 30 segundos. El QR codifica `{ ticketId, eventId, totp }`. La validación online verifica el TOTP actual (±1 ventana de tolerancia). La validación offline usa solo el hash del ticket contra la caché local.

**Consecuencias:**
- (+) Un screenshot del QR caduca en 30-60 segundos, eliminando el fraude por captura.
- (+) Compatible con validación offline (el hash no depende del TOTP).
- (−) Requiere que la app del asistente regenere el QR periódicamente.
- (−) Relojes desincronizados pueden causar falsos negativos (mitigado con ventana ±1).

### ADR-004: Escáner offline con caché de hashes cifrada

**Contexto:** Los venues de eventos (discotecas, festivales al aire libre) frecuentemente tienen conectividad deficiente. El escáner debe funcionar sin internet.

**Decisión:** Al activar el token de escáner, el servidor envía una caché cifrada (AES-256-GCM) con los hashes SHA-256 de todas las entradas válidas. El escáner valida offline comparando el hash computado contra la caché local. Los escaneos offline se almacenan en SQLite y se sincronizan cuando se recupera la conexión.

**Consecuencias:**
- (+) Validación offline en <50ms sin dependencia de red.
- (+) La caché es inútil sin la clave de descifrado (almacenada en SecureStore del dispositivo).
- (+) Resolución de conflictos determinista: primer timestamp gana.
- (−) Entradas revocadas durante la desconexión no se reflejan hasta la reconexión.
- (−) Requiere Phoenix Channels para propagación de invalidaciones en tiempo real.

### ADR-005: Oban para procesamiento en segundo plano

**Contexto:** Operaciones como envío de emails, procesamiento de imágenes, sincronización de búsqueda y procesamiento de webhooks no deben bloquear la respuesta al usuario.

**Decisión:** Oban como sistema de colas persistente respaldado por PostgreSQL.

**Consecuencias:**
- (+) Los jobs sobreviven a reinicios del servidor (persistidos en PostgreSQL).
- (+) Reintentos con backoff exponencial configurables por worker.
- (+) Cron jobs nativos para tareas periódicas (limpieza de sesiones, backups).
- (+) No requiere infraestructura adicional (usa la misma base de datos).
- (−) Throughput limitado por PostgreSQL comparado con RabbitMQ o Kafka (aceptable para el volumen esperado).

### ADR-006: Monorepo Nx con paquetes compartidos

**Contexto:** Cinco aplicaciones (API, web, backoffice, mobile-user, mobile-manager) comparten tipos, componentes UI, cliente GraphQL y configuración.

**Decisión:** Monorepo gestionado con Nx. Paquetes compartidos: `@zeny/ui` (componentes React), `@zeny/types` (interfaces TypeScript), `@zeny/api-client` (Apollo Client + operaciones tipadas), `@zeny/config` (ESLint, Prettier, TSConfig), `@zeny/totp` (helpers criptográficos del escáner).

**Consecuencias:**
- (+) Cambios en tipos o contratos se propagan inmediatamente a todos los consumidores.
- (+) CI ejecuta solo las tareas afectadas por cada cambio.
- (+) Configuración de herramientas centralizada y consistente.
- (−) Mayor complejidad en la configuración inicial del workspace.
- (−) Tiempos de instalación de dependencias más largos que en repos separados.

---

## 3. Modelo de Seguridad

### 3.1 Autenticación

El sistema implementa un modelo de autenticación multicapa:

| Mecanismo | Uso | Detalles |
|-----------|-----|----------|
| Email + contraseña | Registro y login principal | bcrypt cost ≥12, validación de fortaleza |
| OAuth2 | Login social | Google y Apple Sign-In via ueberauth |
| JWT RS256 | Autorización de peticiones | Access token 15min, claims con roles |
| Refresh token | Renovación de sesión | Opaco, hash SHA-256 en BD, rotación obligatoria |
| TOTP 2FA | Segundo factor para managers/admins | nimble_totp, 30s, backup codes cifrados |
| OTP SMS | Verificación de teléfono | 6 dígitos, 10min TTL, rate limited |
| Scanner token | Autenticación del escáner | Alfanumérico ≤8 chars, hash en BD, sin cuenta de usuario |

**Almacenamiento de credenciales:**
- Contraseñas: bcrypt con cost factor 12 (≈80ms por hash).
- Refresh tokens: SHA-256 hash en PostgreSQL.
- Scanner tokens: SHA-256 + salt en PostgreSQL.
- Secretos TOTP: cifrados con clave de aplicación antes de almacenar.
- Backup codes: cifrados en array en PostgreSQL.

**Protección contra fuerza bruta:**
- Bloqueo de cuenta tras 5 intentos fallidos en 15 minutos.
- Rate limiting por IP: 5 intentos de login por 15 minutos.
- Rate limiting de password reset: 3 por hora por email.
- CAPTCHA requerido tras bloqueo.

### 3.2 Autorización (RBAC)

El sistema implementa Control de Acceso Basado en Roles con dos niveles:

**Roles globales:**
- `SUPERADMIN`: Acceso total al sistema, gestión de usuarios y empresas.
- `SUPPORT`: Acceso de lectura a la mayoría de recursos, acciones de soporte.
- `USER`: Rol por defecto, acceso a perfil propio y eventos públicos.

**Roles con ámbito de empresa:**
- `COMPANY_ADMIN`: Gestión completa de la empresa, invitación/eliminación de managers.
- `MANAGER`: Gestión de eventos y venues de la empresa asignada.

**Implementación:**
- Middleware Absinthe verifica rol requerido antes de ejecutar cada resolver.
- Las mutaciones con ámbito de empresa verifican pertenencia y rol del usuario para esa empresa específica.
- El access token JWT incluye los roles de empresa en sus claims, evitando consultas adicionales a BD.
- Las decisiones de autorización se registran en el audit log.

### 3.3 Cifrado y protección de datos

| Dato | En tránsito | En reposo |
|------|-------------|-----------|
| Comunicaciones API | TLS 1.2+ (HSTS) | — |
| Contraseñas | — | bcrypt cost 12 |
| Tokens de refresco | HTTPS | SHA-256 hash |
| Secretos TOTP | HTTPS | AES cifrado con clave de app |
| Caché del escáner | HTTPS (descarga) | AES-256-GCM en SecureStore |
| Datos de pago | Stripe.js (PCI DSS) | Nunca almacenados en ZENY |
| Backups de BD | — | Cifrado AWS KMS |

### 3.4 Cumplimiento OWASP Top 10

| # | Categoría | Medida implementada |
|---|-----------|---------------------|
| A01 | Control de acceso roto | RBAC con middleware, verificación por empresa, audit log |
| A02 | Fallos criptográficos | bcrypt ≥12, RS256, tokens como hashes, AES-256-GCM |
| A03 | Inyección | Queries parametrizadas (Ecto), changesets, sin SQL raw |
| A04 | Diseño inseguro | Modelado de amenazas, defensa en profundidad, rate limiting |
| A05 | Configuración insegura | Headers de seguridad (CSP, HSTS, X-Frame-Options), introspección deshabilitada en producción |
| A06 | Componentes vulnerables | Dependabot, `mix deps.audit`, `pnpm audit` en CI |
| A07 | Fallos de autenticación | Bloqueo de cuenta, rate limiting, 2FA obligatorio para roles elevados |
| A08 | Fallos de integridad | Verificación HMAC de webhooks, audit logs inmutables, idempotencia |
| A09 | Fallos de logging | Logging estructurado, Sentry, Prometheus, audit trail |
| A10 | SSRF | Sin fetching de URLs controladas por usuario |

### 3.5 Protecciones adicionales

- **CSRF:** Tokens por sesión en formularios web; apps móviles usan Bearer token (inmune a CSRF).
- **XSS:** Content-Security-Policy, escape de contenido generado por usuario, sanitización HTML con whitelist.
- **Anti-scraping:** Honeypots en formularios, validación de User-Agent, rate limiting, bloqueo temporal de IPs sospechosas.
- **GraphQL:** Límite de profundidad (10 niveles), análisis de complejidad (200 puntos máximo), introspección deshabilitada en producción.
- **Webhooks:** Verificación de firma HMAC por proveedor, procesamiento asíncrono con idempotencia.
- **Secretos:** AWS Secrets Manager con cifrado KMS, rotación automática cada 30 días para credenciales de BD.

### 3.6 GDPR y protección de datos

- **Exportación de datos:** Generación asíncrona de JSON con todos los datos del usuario (Oban job).
- **Eliminación de cuenta:** Anonimización de datos personales preservando audit logs (retención 7 años).
- **Consentimiento:** Preferencias de notificación granulares (email, push, SMS por categoría).
- **Minimización:** Los audit logs excluyen contraseñas, tokens y PII sensible.

---

## 4. Análisis de Rendimiento

### 4.1 Objetivos de rendimiento

| Métrica | Objetivo | Requisito |
|---------|----------|-----------|
| Tiempo de respuesta API (p99) | < 300ms | Req. 28.1 |
| Búsqueda full-text (p99) | < 100ms | Req. 56.6 |
| Usuarios concurrentes en pico | 50.000 | Req. 28.2 |
| Validación online de entrada | < 100ms | Objetivo de plataforma |
| Validación offline de entrada | < 50ms | Objetivo de plataforma |
| Tasa de error bajo carga | < 1% | — |
| Actualización de dashboard en tiempo real | < 200ms | — |

### 4.2 Estrategia de optimización

**Nivel de base de datos:**
- Connection pooling (DBConnection/Ecto) para reutilización de conexiones.
- Índices en campos frecuentemente consultados: email, username, company_id, event visibility, start_date.
- Índice GIN para búsqueda en arrays de tags.
- Índice parcial en coordenadas (solo venues con ubicación).
- Dataloader para resolver N+1 en consultas GraphQL anidadas.
- Paginación cursor para evitar `OFFSET` en conjuntos grandes.

**Nivel de caché (Redis):**
- Patrón cache-aside para datos frecuentemente leídos (eventos publicados, perfiles de empresa).
- TTL configurado por tipo de dato (eventos: 5min, perfiles: 15min, configuración: 1h).
- Invalidación selectiva en escrituras.
- Rate limiting distribuido con contadores atómicos.

**Nivel de aplicación:**
- Procesos BEAM ligeros para cada conexión (sin thread pool limitado).
- Procesamiento asíncrono de operaciones no críticas (emails, indexación, procesamiento de imágenes).
- Compresión gzip en respuestas HTTP.
- Idempotencia con caché Redis (24h TTL) para evitar procesamiento duplicado.

**Nivel de búsqueda:**
- Meilisearch para búsqueda full-text con tolerancia a errores tipográficos.
- Indexación asíncrona via Oban workers (no bloquea la respuesta de creación/actualización).
- Fallback a PostgreSQL LIKE si Meilisearch no está disponible.

### 4.3 Metodología de pruebas de carga

**Herramienta:** k6 (Grafana Labs) — seleccionada por su bajo consumo de recursos por usuario virtual, scripting en JavaScript ES6 y soporte nativo de thresholds.

**Escenarios de prueba:**

| Escenario | Distribución | Descripción |
|-----------|-------------|-------------|
| Navegación de eventos | 60% | Listado, paginación, detalle de evento |
| Búsqueda | 25% | Full-text search, typeahead |
| Autenticación | 10% | Login, refresh token |
| Acciones autenticadas | 5% | Perfil, operaciones de gestión |

**Estrategia de ramp-up (prueba completa):**

```
Fase 1: Calentamiento    (2 min)  →    100 VUs
Fase 2: Rampa inicial    (5 min)  →  5.000 VUs
Fase 3: Rampa media      (5 min)  → 20.000 VUs
Fase 4: Rampa máxima     (5 min)  → 50.000 VUs
Fase 5: Carga sostenida  (10 min) → 50.000 VUs
Fase 6: Enfriamiento     (5 min)  →      0 VUs
```

Duración total: ~32 minutos.

**Criterios de aceptación automáticos (thresholds):**

```javascript
thresholds: {
  'http_req_duration{type:api}':    ['p(99)<300'],   // < 300ms p99
  'http_req_duration{type:search}': ['p(99)<100'],   // < 100ms p99
  'http_req_duration{type:auth}':   ['p(99)<300'],   // < 300ms p99
  'http_req_failed':                ['rate<0.01'],   // < 1% errores
}
```

### 4.4 Resultados esperados por entorno

**Entorno de desarrollo (laptop):**

| Operación | p50 | p99 | Notas |
|-----------|-----|-----|-------|
| Login | 30–80ms | 150–250ms | bcrypt domina el tiempo |
| Refresh token | 5–20ms | 30–80ms | Solo validación de token |
| Listado de eventos | 10–40ms | 50–150ms | Ecto + PostgreSQL |
| Detalle de evento | 5–25ms | 30–100ms | Fetch de registro único |
| Búsqueda (GraphQL) | 15–50ms | 40–120ms | Meilisearch + capa API |
| Búsqueda (directa) | 3–15ms | 10–40ms | Solo Meilisearch |

**Entorno de producción (AWS — 3+ instancias API, RDS, ElastiCache):**

| Operación | p50 | p99 | Objetivo |
|-----------|-----|-----|----------|
| Login | 40–100ms | < 300ms | ✓ Req. 28.1 |
| Refresh token | 5–15ms | < 50ms | ✓ |
| Listado de eventos | 10–30ms | < 300ms | ✓ Req. 28.1 |
| Búsqueda | 10–30ms | < 100ms | ✓ Req. 56.6 |
| Validación online | 20–50ms | < 100ms | ✓ |

### 4.5 Escalabilidad horizontal

La arquitectura permite escalado horizontal en todos los niveles:

- **API:** Instancias Phoenix stateless detrás de load balancer. Auto-scaling basado en CPU/memoria (HPA de Kubernetes: 3–20 pods).
- **Base de datos:** Réplicas de lectura para consultas de listado y búsqueda. Escrituras en instancia primaria.
- **Redis:** Cluster con 3 nodos y failover automático.
- **Workers Oban:** Pods dedicados para procesamiento en segundo plano, escalables independientemente.
- **Meilisearch:** Instancia dedicada con StatefulSet para persistencia.

**Cuellos de botella identificados y mitigaciones:**

| Cuello de botella | Causa | Mitigación |
|-------------------|-------|------------|
| bcrypt en login | CPU-bound (cost 12) | Escalado horizontal de instancias API |
| Pool de conexiones BD | Límite de conexiones PostgreSQL | PgBouncer + pool sizing por instancia |
| Escrituras concurrentes | Compra simultánea de entradas | Bloqueo optimista + decremento atómico |
| Búsqueda bajo pico | Indexación durante pico de tráfico | Cola de indexación con prioridad baja |

### 4.6 Monitorización y alertas

**Stack de observabilidad:**
- **Métricas:** Prometheus (scraping cada 15s) + Grafana (dashboards).
- **Trazas:** OpenTelemetry → Jaeger (trazas distribuidas con correlación de request ID).
- **Logs:** Logging estructurado JSON + Sentry para errores.
- **Alertas:** Reglas Prometheus con notificación vía AlertManager.

**Alertas configuradas:**
- Respuesta API p99 > 300ms durante 5 minutos.
- Uso de memoria > 1GB por instancia.
- Run queue BEAM > 10 (indica saturación de schedulers).
- Query PostgreSQL > 1000ms.
- Tasa de error > 1% en ventana de 5 minutos.
- Caché Redis: hit rate < 80%.

---

## Referencias

| Documento | Ubicación | Contenido |
|-----------|-----------|-----------|
| Stack tecnológico | `STACK.md` | Decisiones tecnológicas detalladas |
| Arquitectura | `docs/ARCHITECTURE.md` | Diagramas y módulos del sistema |
| Seguridad | `docs/SECURITY_CHECKLIST.md` | Checklist OWASP y herramientas |
| Rendimiento | `docs/PERFORMANCE.md` | Scripts k6 y metodología de carga |
| Escáner | `SCANNER_BEHAVIOUR.md` | Especificación completa del modo escáner |
| Requisitos | `.kiro/specs/core-platform-foundation/requirements.md` | Criterios de aceptación |
| Diseño | `.kiro/specs/core-platform-foundation/design.md` | Arquitectura y contratos |
