# Guión de Demo — ZENY Platform (TFG)

> Guión paso a paso para la presentación del Trabajo Fin de Grado.
> Duración estimada: 15-20 minutos.
> Última actualización: junio 2025.

---

## Requisitos Previos

Antes de la presentación, verificar que todo está operativo:

```bash
# 1. Servicios Docker levantados
docker compose -f infrastructure/docker/docker-compose.yml up -d

# 2. API corriendo
bash run_in_api.sh mix phx.server

# 3. Web corriendo
pnpm exec nx run web:dev

# 4. Backoffice corriendo
pnpm exec nx run backoffice:dev

# 5. Verificar health check
curl http://localhost:4000/health
```

Si algo falla, ejecutar el script de reset:

```powershell
.\scripts\demo-reset.ps1
```

### URLs de la Demo

| Servicio | URL |
|----------|-----|
| Web (público) | http://localhost:3000 |
| Backoffice (admin) | http://localhost:3001 |
| API / GraphiQL | http://localhost:4000/graphiql |
| Mailhog (emails) | http://localhost:8025 |

### Credenciales

| Rol | Email | Contraseña |
|-----|-------|------------|
| SUPERADMIN | `admin@zeny.app` | `Admin123!` |
| Company Admin | `carlos.garcia@nochesdeverano.es` | `Admin123!` |
| Usuario regular | `javier.moreno@gmail.com` | `User1234!` |

### Scanner Tokens

| Token | Evento | Zona |
|-------|--------|------|
| `FEST01` | Noches de Verano Festival 2025 | Principal |
| `FEST02` | Noches de Verano Festival 2025 | VIP |
| `TEAT01` | La Casa de Bernarda Alba | Principal |
| `NEON01` | NEON Sessions: Amelie Lens | Principal |
| `WIZK01` | Real Madrid vs FC Barcelona | General |

---

## Estructura de la Demo

```
1. Introducción y contexto           (~2 min)
2. Flujo del usuario final           (~5 min)
   2a. Registro
   2b. Explorar eventos
   2c. Compra de entrada
3. Flujo del escáner                  (~5 min)
   3a. Activación con token
   3b. Validación online (TOTP)
   3c. Validación offline (hash cache)
   3d. Revocación en tiempo real
4. Panel de administración            (~4 min)
   4a. Backoffice (SUPERADMIN)
   4b. Gestión de empresa y eventos
5. Arquitectura técnica               (~3 min)
   5a. GraphiQL en vivo
   5b. Métricas y observabilidad
```

---

## 1. Introducción y Contexto

**Narración sugerida:**

> "ZENY es una plataforma SaaS de ticketing para eventos en vivo. Su diferenciador principal es un sistema de validación de entradas que funciona sin conexión a internet, usando caches criptográficos y tickets TOTP que rotan cada 30 segundos. Esto resuelve un problema real: en festivales y discotecas, la cobertura móvil es inexistente."

**Mostrar:** Diagrama de arquitectura (slide o `docs/ARCHITECTURE.md`).

---

## 2. Flujo del Usuario Final

### 2a. Registro de nuevo usuario

**Acción:** Abrir http://localhost:3000 en el navegador.

1. Click en "Registrarse"
2. Rellenar formulario:
   - Email: `demo.tribunal@gmail.com`
   - Username: `demo_tribunal`
   - Contraseña: `Demo1234!`
3. Click en "Crear cuenta"
4. **Mostrar:** El token JWT devuelto (abrir DevTools → Network → ver respuesta)
5. **Mostrar:** Email de bienvenida en Mailhog (http://localhost:8025)

**Puntos clave a mencionar:**
- Contraseña hasheada con bcrypt (cost 12)
- JWT firmado con RS256 (clave asimétrica)
- Access token: 15 min / Refresh token: 7 días

> **Alternativa rápida:** Si el registro no funciona en la web, hacer login directamente con `javier.moreno@gmail.com` / `User1234!`

### 2b. Explorar eventos

**Acción:** Navegar a la sección de eventos.

1. Mostrar el listado de eventos publicados (12 eventos)
2. Filtrar por categoría: "Música"
3. Abrir detalle de "Noches de Verano Festival 2025"
4. **Destacar:**
   - Solo se muestran eventos con `visibility: published`
   - Los 3 eventos en borrador NO aparecen
   - Paginación con cursor (Relay connections)

### 2c. Compra de entrada

**Acción:** Desde el detalle del evento, seleccionar tipo de entrada.

1. Seleccionar "Entrada General" (75€)
2. Proceder al pago (Stripe test mode)
3. **Mostrar:** Ticket generado con QR code
4. **Explicar:** El QR contiene `ticketId + eventId + TOTP` — el TOTP rota cada 30 segundos

**Puntos clave:**
- El ticket tiene un `totp_secret` único cifrado en BD
- El QR es dinámico: una captura de pantalla caduca en 30s
- Anti-fraude: imposible duplicar o falsificar

> **Fallback:** Si Stripe no está configurado, mostrar los tickets ya existentes del usuario `javier.moreno@gmail.com` que tiene 4 entradas compradas.

---

## 3. Flujo del Escáner (Diferenciador Principal)

> "Esta es la parte más innovadora del proyecto. El escáner funciona sin internet."

### 3a. Activación con token

**Acción:** Abrir la app ZENY Manager (o simular con GraphiQL).

1. Entrar en "Modo Escáner"
2. Introducir token: `FEST01`
3. **Explicar lo que ocurre:**
   - El token se hashea (SHA-256 + salt) y se compara con la BD
   - El servidor devuelve un cache cifrado (AES-256-GCM) con los hashes de todas las entradas del evento
   - El cache se almacena en SecureStore del dispositivo
   - Se abre conexión Phoenix Channel para actualizaciones en tiempo real

**Query GraphiQL (alternativa):**

```graphql
# POST /api/scanner/activate
# Header: Content-Type: application/json
# Body:
{
  "token": "FEST01",
  "deviceId": "demo-device-001"
}
```

### 3b. Validación online (TOTP)

**Acción:** Escanear un QR de ticket activo.

1. Apuntar la cámara al QR del ticket de Javier (Festival General)
2. **Resultado:** Pantalla verde "✓ VÁLIDO" — nombre del titular + tipo de entrada
3. **Explicar:**
   - Online: el servidor valida hash + TOTP + no-usado
   - Respuesta en < 500ms
   - Se registra en audit log

### 3c. Validación offline (hash cache)

**Acción:** Simular pérdida de conexión.

1. Activar modo avión en el dispositivo (o desconectar WiFi)
2. Escanear otro QR
3. **Resultado:** Pantalla verde con banner "⚠ Offline — Sync pendiente"
4. **Explicar:**
   - El hash del ticket se busca en el cache local
   - Validación en < 50ms (sin red)
   - Se guarda en cola de sincronización (SQLite local)
   - Al recuperar conexión, se sincroniza automáticamente

**Puntos clave a destacar:**
- El cache es inútil sin el pepper del servidor (seguridad)
- Resolución de conflictos: "primer timestamp gana"
- Funciona en festivales con 15.000 personas sin cobertura

### 3d. Revocación en tiempo real

**Acción:** Demostrar revocación instantánea.

1. Desde el panel de Manager, revocar un ticket
2. **Mostrar:** El escáner recibe la actualización via Phoenix Channel en < 1 segundo
3. Intentar escanear el ticket revocado → Pantalla roja "✗ INVÁLIDO"

**Narración:**

> "Si un asistente solicita un reembolso o se detecta fraude, la revocación se propaga a todos los escáneres en menos de un segundo, incluso si están en diferentes puertas del recinto."

---

## 4. Panel de Administración

### 4a. Backoffice — SUPERADMIN

**Acción:** Abrir http://localhost:3001 y hacer login con `admin@zeny.app` / `Admin123!`

1. **Dashboard:** Mostrar estadísticas globales
   - Usuarios totales, eventos activos, empresas registradas
   - Gráficas de actividad
2. **Gestión de usuarios:** Listar los 10 usuarios del sistema
   - Mostrar roles: SUPERADMIN, SUPPORT, USER
   - Mostrar empresas asociadas a cada usuario
3. **Audit logs:** Mostrar registro de acciones
   - Filtrar por tipo de acción (login, create_event, etc.)
   - Destacar: inmutables, retención 7 años, cumplimiento GDPR
4. **Gestión de empresas:** Ver las 4 empresas registradas
   - Noches de Verano, Teatro Lope de Vega, Madrid Sports, Neon Club

### 4b. Gestión de empresa y eventos (Company Admin)

**Acción:** Hacer login como `carlos.garcia@nochesdeverano.es` / `Admin123!`

1. **Panel de empresa:** Ver "Noches de Verano Producciones"
2. **Eventos:** Mostrar los eventos de la empresa
   - Publicados, borradores, archivados
3. **Crear evento nuevo** (opcional):
   - Título: "Demo Live — Concierto Prueba"
   - Fechas, venue, categoría
   - Guardar como borrador → publicar
4. **Scanner tokens:** Mostrar tokens activos (FEST01, FEST02)
   - Estadísticas de escaneos por token
5. **Equipo:** Mostrar managers invitados
   - Pablo Ruiz como MANAGER

---

## 5. Arquitectura Técnica (para el tribunal)

### 5a. GraphiQL en vivo

**Acción:** Abrir http://localhost:4000/graphiql

Ejecutar queries de ejemplo:

```graphql
# Login
mutation {
  login(input: { email: "javier.moreno@gmail.com", password: "User1234!" }) {
    accessToken
    refreshToken
    user {
      id
      email
      username
    }
  }
}
```

```graphql
# Listar eventos públicos (con el token del login anterior)
query {
  events(first: 5, filter: { visibility: PUBLISHED }) {
    edges {
      node {
        title
        category
        startDate
        venue { name }
        company { name }
      }
    }
    pageInfo {
      hasNextPage
      endCursor
    }
  }
}
```

**Puntos a destacar:**
- Paginación cursor-based (Relay)
- Autorización por middleware (roles)
- Introspección deshabilitada en producción
- Límite de profundidad: 10 niveles

### 5b. Métricas y observabilidad

**Acción:** Mostrar brevemente:

1. **Health check:** `curl http://localhost:4000/health` → JSON con estado de DB, Redis, Meilisearch
2. **Prometheus metrics:** `http://localhost:4000/metrics` → contadores HTTP, latencias
3. **Jaeger UI** (si está corriendo): http://localhost:16686 → trazas distribuidas
4. **LiveDashboard:** http://localhost:4000/dev/dashboard → procesos Erlang, memoria, ETS

---

## Plan de Contingencia

### Si la API no arranca

```bash
# Verificar que Docker está corriendo
docker compose -f infrastructure/docker/docker-compose.yml ps

# Reiniciar solo la BD
docker compose -f infrastructure/docker/docker-compose.yml restart postgres

# Re-migrar
bash run_in_api.sh mix ecto.reset
bash run_in_api.sh mix run priv/repo/seeds/demo.exs
bash run_in_api.sh mix phx.server
```

### Si la web no carga

```bash
# Reinstalar dependencias
pnpm install
pnpm exec nx run web:dev
```

### Si el login falla

Usar GraphiQL directamente para demostrar la API:

```graphql
mutation {
  login(input: { email: "admin@zeny.app", password: "Admin123!" }) {
    accessToken
    user { email globalRole }
  }
}
```

### Si el escáner no funciona

Demostrar el flujo con `curl` o GraphiQL:

```bash
# Activar scanner token
curl -X POST http://localhost:4000/api/scanner/activate \
  -H "Content-Type: application/json" \
  -d '{"token": "FEST01", "deviceId": "demo-001"}'

# Verificar ticket (con el token activado)
curl -X POST http://localhost:4000/api/scanner/verify \
  -H "Content-Type: application/json" \
  -H "X-Scanner-Token: FEST01" \
  -d '{"qrPayload": "<payload-del-ticket>"}'
```

### Si Stripe no está configurado

Saltar la sección de compra y mostrar directamente los tickets ya existentes:
- Javier tiene 4 entradas (Festival, Amelie Lens, Basketball, Solomun)
- Sofía tiene 3 entradas (Festival VIP, Comedia, Solomun)
- David tiene 3 entradas (Teatro, Maratón)

### Si nada funciona (último recurso)

1. Mostrar el código fuente y explicar la arquitectura
2. Usar las slides/diagramas preparados
3. Mostrar los tests pasando: `bash run_in_api.sh mix test.fast`
4. Mostrar el schema GraphQL en el código

---

## Checklist Pre-Demo

- [ ] Docker Compose corriendo (`docker compose ps` — todos healthy)
- [ ] API respondiendo (`curl localhost:4000/health`)
- [ ] Web cargando (`http://localhost:3000`)
- [ ] Backoffice cargando (`http://localhost:3001`)
- [ ] Mailhog accesible (`http://localhost:8025`)
- [ ] Login funciona en GraphiQL (probar con admin@zeny.app)
- [ ] Datos de demo presentes (verificar que hay 19 eventos)
- [ ] Scanner token FEST01 funciona (probar activación)
- [ ] Navegador con DevTools listo (para mostrar JWT)
- [ ] Segundo navegador/pestaña para Backoffice
- [ ] Slides de arquitectura preparadas como backup

---

## Notas para el Presentador

1. **Ritmo:** No correr. Dejar que el tribunal vea las pantallas.
2. **Narración:** Explicar el "por qué" antes del "cómo". El tribunal valora decisiones de diseño.
3. **Diferenciadores:** Volver siempre a los 3 puntos fuertes:
   - Validación offline con hash cache criptográfico
   - Tickets TOTP anti-captura (rotan cada 30s)
   - Revocación en tiempo real via Phoenix Channels
4. **Preguntas esperadas:**
   - "¿Qué pasa si dos escáneres offline validan el mismo ticket?" → Primer timestamp gana, conflicto resuelto en sync.
   - "¿Por qué Elixir?" → Concurrencia masiva (BEAM VM), Phoenix Channels nativos, tolerancia a fallos.
   - "¿Cómo escala?" → Stateless API + Redis + PostgreSQL con connection pooling. Target: 50K concurrent.
   - "¿Seguridad del QR?" → TOTP 30s + hash SHA-256 + pepper servidor. Screenshot inútil en 30s.
5. **Si algo falla:** No entrar en pánico. Usar el plan de contingencia. El tribunal valora la capacidad de reacción.
