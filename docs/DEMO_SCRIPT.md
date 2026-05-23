# Guión de Demo en Vivo — ZENY Platform

> **Contexto:** Este documento es el guión para la demostración en vivo durante la defensa del TFG. Duración total: 5 minutos. Cada paso tiene un timing asignado y un objetivo claro.

---

## 1. Flujo de Demo Paso a Paso (con timing)

**Duración total: 5 minutos**

### Paso 1 — Sistema en funcionamiento (30s)

**Objetivo:** Demostrar que la plataforma está corriendo y es funcional.

1. Abrir terminal → mostrar `docker compose ps` con todos los servicios healthy
2. Abrir navegador → `http://localhost:4000/health` → JSON con status OK
3. Abrir `http://localhost:4000/graphiql` → mostrar la interfaz GraphiQL con el schema cargado
4. Abrir, si el tribunal pide contratos, `http://localhost:4000/docs/graphql.sdl` o `http://localhost:4000/docs/openapi.json` (solo disponibles en dev/test)
5. Comentar brevemente: "API Phoenix con GraphQL, PostgreSQL, Redis, Meilisearch — todo levantado"

**Narración sugerida:**
> "Aquí tenemos el sistema completo corriendo en local con Docker. La API responde correctamente y podemos explorar el schema GraphQL con más de 50 tipos y 30 queries/mutations."

---

### Paso 2 — Login y navegación de eventos (45s)

**Objetivo:** Mostrar autenticación JWT y búsqueda con Meilisearch.

1. Abrir `http://localhost:3000` (Web App)
2. Hacer login con `javier.moreno@gmail.com` / `User1234!`
3. Navegar a la lista de eventos → mostrar los 12 eventos publicados
4. Usar la barra de búsqueda: escribir "festval" (con typo) → mostrar que Meilisearch devuelve "Noches de Verano Festival 2025" gracias a la tolerancia a errores tipográficos
5. Buscar "techno" → mostrar resultados filtrados por tag

**Narración sugerida:**
> "Login con JWT RS256, access token de 15 minutos. La búsqueda usa Meilisearch con respuesta inferior a 100ms y tolerancia a errores tipográficos."

---

### Paso 3 — Ticket TOTP con QR dinámico (45s)

**Objetivo:** Demostrar el sistema anti-fraude — QR que rota cada 30 segundos.

1. Navegar a "Mis Entradas" en la web o abrir la app mobile-user
2. Abrir un ticket comprado previamente (del seed de demo)
3. Mostrar el código QR con el countdown de 30 segundos
4. **Esperar a que el código rote** — señalar visualmente la transición del QR
5. Explicar: "Cada 30 segundos se genera un nuevo código TOTP según RFC 6238. Una captura de pantalla caduca antes de poder usarse."

**Narración sugerida:**
> "Este es el diferenciador principal de ZENY. El QR cambia cada 30 segundos usando TOTP — el mismo estándar que Google Authenticator. Es criptográficamente imposible duplicar una entrada."

---

### Paso 4 — Escáner online (1 min)

**Objetivo:** Validación de ticket en tiempo real con conexión a internet.

1. Abrir la app mobile-manager o usar la interfaz de escáner
2. Activar el escáner con el token `FEST01`
3. Mostrar que se conecta al Phoenix Channel (`scanner:EVENT_ID`)
4. Escanear el ticket del paso anterior (QR actual)
5. Mostrar resultado: **pantalla verde — "VÁLIDO"** con datos del asistente
6. Mencionar: "Se ha generado un registro en el audit log automáticamente"

**Narración sugerida:**
> "El escáner verifica el ámbito del evento, el código TOTP y el estado del ticket. Validación online en menos de 100ms. Cada escaneo queda registrado en el audit log inmutable."

---

### Paso 5 — Validación offline (1 min)

**Objetivo:** Demostrar la capacidad offline — el diferenciador clave frente a la competencia.

1. **Desconectar la red** — desactivar WiFi visiblemente o desconectar cable
2. Mostrar el indicador "Sin conexión" en la interfaz del escáner
3. Escanear un ticket → mostrar resultado: **pantalla verde con badge "Offline"**
4. Explicar: "La decisión se toma en menos de 50ms usando la caché cifrada AES-256-GCM descargada previamente"
5. **Reconectar la red** — activar WiFi o reconectar cable
6. Mostrar la sincronización automática — los escaneos offline se envían al servidor
7. Mencionar la resolución de conflictos: "first-scan-wins por timestamp"

**Narración sugerida:**
> "Esto es lo que ninguna otra plataforma ofrece. Sin internet, el escáner valida localmente con la caché cifrada. Al reconectar, sincroniza automáticamente. Ideal para festivales, naves industriales o recintos sin cobertura."

---

### Paso 6 — Backoffice y audit logs (45s)

**Objetivo:** Mostrar el panel de administración y la trazabilidad completa.

1. Abrir `http://localhost:3001` (Backoffice)
2. Login con `admin@zeny.app` / `Admin123!`
3. Mostrar el Dashboard con métricas generales
4. Navegar a **Audit Logs**
5. Mostrar los registros de los escaneos que acabamos de realizar (online + offline sincronizado)
6. Señalar los campos: timestamp, usuario, acción, resultado, modo (online/offline)

**Narración sugerida:**
> "El backoffice muestra trazabilidad completa. Aquí vemos los escaneos que acabamos de hacer — tanto el online como el offline ya sincronizado. Cada acción queda registrada de forma inmutable."

---

### Paso 7 — Cierre (15s)

**Objetivo:** Recapitular lo demostrado.

> "En 5 minutos hemos visto: autenticación segura, búsqueda tolerante a errores, tickets TOTP anti-fraude, validación online y offline, sincronización diferida, y trazabilidad completa en el backoffice. Todo esto con un stack de Elixir, Phoenix, Next.js y Expo."

---

## 2. Plan de Contingencia (si algo falla)

| Problema | Plan B |
|----------|--------|
| **API no arranca** | Mostrar vídeo pre-grabado de la demo completa |
| **Web no carga** | Usar GraphiQL directamente para ejecutar queries y mutations |
| **Escáner falla** | Demostrar con comandos `curl` contra la API REST del escáner |
| **Desconexión de red no funciona** | Explicar el flujo verbalmente con los diagramas de la presentación |
| **Todo falla** | Reproducir vídeo de backup + mostrar código fuente + mostrar los últimos resultados documentados de tests, aclarando que la verificación final del entorno demo sigue pendiente hasta el dry run |

### Comandos curl de respaldo (escáner)

> Para `/api/scanner/verify`, copia el `totp` del QR que se esté mostrando en ese momento. Si se omite o está caducado, el servidor devolverá `invalid` porque la validación online comprueba ámbito del evento + TOTP + estado de uso.

```bash
# Activar escáner
curl -X POST http://localhost:4000/api/scanner/activate \
  -H "Content-Type: application/json" \
  -d '{"token": "FEST01", "deviceId": "demo-device-001"}'

# Verificar ticket
curl -X POST http://localhost:4000/api/scanner/verify \
  -H "Content-Type: application/json" \
  -H "X-Scanner-Token: FEST01" \
  -d '{"qrPayload": "{\"ticketId\":\"<TICKET_ID>\",\"eventId\":\"<EVENT_ID>\",\"totp\":\"<TOTP_ACTUAL_DEL_QR>\"}"}'

# Sincronizar escaneos offline
curl -X POST http://localhost:4000/api/scanner/sync \
  -H "Content-Type: application/json" \
  -H "X-Scanner-Token: FEST01" \
  -d '{"scans":[{"id":"local-1","ticketId":"<TICKET_ID>","eventId":"<EVENT_ID>","deviceId":"demo-device-001","scannedAt":"2026-06-01T21:30:00Z","result":"valid"}]}'

# Refrescar caché cifrada
curl -X GET http://localhost:4000/api/scanner/cache/refresh \
  -H "X-Scanner-Token: FEST01"
```

### Vídeo de backup

- Ubicación: `docs/demo_backup_video.mp4` (o USB de respaldo)
- Duración: 5–7 minutos
- Contenido: grabación previa del flujo completo descrito arriba
- Grabar al menos 48h antes de la defensa

---

## 3. Datos Pre-Sembrados

El seed de demo crea un entorno realista con contenido en español:

```bash
bash run_in_api.sh mix run priv/repo/seeds/demo.exs
```

### Resumen del seed

| Entidad | Cantidad | Detalle |
|---------|----------|---------|
| Usuarios | 10 | 1 superadmin, 1 soporte, 4 admins de empresa, 2 managers, 3 usuarios regulares |
| Empresas | 4 | Noches de Verano, Teatro Lope de Vega, Madrid Sports Events, Neon Club Madrid |
| Venues | 7 | Parque Tierno Galván, Teatro (2 salas), WiZink Center, Retiro, Neon Club, Sala Siroco |
| Eventos | 19 | 12 publicados, 3 borradores, 4 archivados |
| Tipos de entrada | ~15 | General, VIP, Early Bird, Patio de Butacas, etc. |
| Tickets | Pre-generados con secretos TOTP | Listos para escanear |
| Scanner tokens | FEST01 | Asociado al evento principal del festival |

### Credenciales clave para la demo

| Rol | Email | Contraseña | Uso en demo |
|-----|-------|------------|-------------|
| **SUPERADMIN** | `admin@zeny.app` | `Admin123!` | Backoffice (Paso 6) |
| **Usuario regular** | `javier.moreno@gmail.com` | `User1234!` | Login web (Paso 2) |
| **Admin empresa** | `carlos.garcia@nochesdeverano.es` | `Admin123!` | Gestión de eventos |
| **Manager** | `pablo.ruiz@nochesdeverano.es` | `Admin123!` | Escáner |

### Token de escáner

- **Token:** `FEST01`
- **Asociado a:** Noches de Verano Festival 2025
- **Venue:** Parque Tierno Galván — Recinto Ferial (15.000 capacidad)

### Tarjeta de test Stripe

- **Número:** `4242 4242 4242 4242`
- **Expiración:** cualquier fecha futura (ej: 12/26)
- **CVC:** cualquier 3 dígitos (ej: 123)
- **ZIP:** cualquier código postal (ej: 28001)

---

## 4. Checklist Pre-Demo (día de la presentación)

Completar **al menos 1 hora antes** de la defensa:

### Infraestructura

- [ ] Docker Desktop arrancado y con suficiente memoria (mínimo 4GB asignados)
- [ ] Servicios Docker corriendo: `docker compose -f infrastructure/docker/docker-compose.yml up -d`
- [ ] Verificar todos healthy: `docker compose -f infrastructure/docker/docker-compose.yml ps`

### API

- [ ] Seed de demo cargado: `bash run_in_api.sh mix run priv/repo/seeds/demo.exs`
- [ ] API arrancada: `bash run_in_api.sh mix phx.server`
- [ ] Health check OK: `curl http://localhost:4000/health`
- [ ] GraphiQL accesible: `http://localhost:4000/graphiql`
- [ ] Docs runtime accesibles en dev/test: `http://localhost:4000/docs/graphql.sdl` y `http://localhost:4000/docs/openapi.json`

### Frontend

- [ ] Web cargando: `pnpm exec nx run web:dev` → `http://localhost:3000`
- [ ] Backoffice cargando: `pnpm exec nx run backoffice:dev` → `http://localhost:3001`
- [ ] Login funciona en web con `javier.moreno@gmail.com` / `User1234!`
- [ ] Login funciona en backoffice con `admin@zeny.app` / `Admin123!`

### Escáner y tickets

- [ ] Al menos 1 ticket con secreto TOTP existe (verificar en DB o via GraphQL)
- [ ] Token `FEST01` existe y está activo
- [ ] QR del ticket rota correctamente cada 30 segundos

### Validación offline

- [ ] Método de desconexión de red probado (WiFi toggle o cable)
- [ ] Caché del escáner descargada previamente (`POST /api/scanner/activate` o `GET /api/scanner/cache/refresh`)
- [ ] Escaneo offline funciona tras desconectar
- [ ] Reconexión y sincronización verificadas

### Contingencia

- [ ] Vídeo de backup grabado y accesible (USB o disco local)
- [ ] Comandos curl de respaldo copiados y listos
- [ ] Presentación Marp exportada a PDF como respaldo

### Entorno de presentación

- [ ] Resolución de pantalla adecuada para proyector (1920×1080 o 1280×720)
- [ ] Zoom del navegador al 110–125% para legibilidad
- [ ] Notificaciones del sistema desactivadas
- [ ] Pestañas y aplicaciones innecesarias cerradas
- [ ] Terminal con fuente grande visible desde la distancia

---

## 5. Orden de arranque (día D)

Ejecutar en este orden exacto:

```bash
# 1. Servicios Docker
docker compose -f infrastructure/docker/docker-compose.yml up -d

# 2. Verificar servicios
docker compose -f infrastructure/docker/docker-compose.yml ps

# 3. Seed de demo (si no está cargado)
bash run_in_api.sh mix run priv/repo/seeds/demo.exs

# 4. API Phoenix
bash run_in_api.sh mix phx.server

# 5. Web (en otra terminal)
pnpm exec nx run web:dev

# 6. Backoffice (en otra terminal)
pnpm exec nx run backoffice:dev

# 7. Verificación final
curl http://localhost:4000/health
```

---

## 6. Tips para la presentación en vivo

- **No improvisar** — seguir este guión paso a paso
- **Narrar mientras se hace** — el tribunal necesita contexto de lo que está viendo
- **Si algo tarda** — llenar el silencio explicando la arquitectura
- **Si algo falla** — no entrar en pánico, ir directamente al Plan B correspondiente
- **Mantener el ritmo** — 5 minutos pasan rápido, no detenerse en detalles menores
- **Practicar al menos 3 veces** antes del día de la defensa

---

*Referencia: Requisito 90.2 — Demostración en vivo de la plataforma*
*Spec: `.kiro/specs/core-platform-foundation`*
