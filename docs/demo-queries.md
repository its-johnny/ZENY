# Queries de Demo para GraphiQL

Documento con queries listas para copiar-pegar en **GraphiQL** (`http://localhost:4000/graphiql`) durante la presentación del TFG.

## Credenciales de Demo

| Rol           | Email                              | Contraseña |
| ------------- | ---------------------------------- | ---------- |
| Usuario (TFG) | `user@zeny.es`                     | `User1234!` |
| Manager (TFG) | `manager@zeny.es`                  | `Manager1234!` |
| SUPERADMIN    | `admin@zeny.es` / `admin@zeny.app` | `Admin1234!` / `Admin123!` |
| Company Admin | `carlos.garcia@nochesdeverano.es`  | `Admin123!` |
| Usuario       | `javier.moreno@gmail.com`          | `User1234!` |

Tabla completa: [`DEMO_CUENTAS_Y_COMANDOS.md`](DEMO_CUENTAS_Y_COMANDOS.md). Compras demo: `DEMO_MODE=true` → `confirmDemoOrder`.

## Configuración de Headers

Tras obtener un `accessToken` con login, configurar el header HTTP en GraphiQL:

```json
{
  "Authorization": "Bearer <accessToken>"
}
```

---

## 1. Flujo de Autenticación

### 1.1 Registro de usuario nuevo

```graphql
mutation Register {
  register(input: {
    email: "demo.user@example.com"
    username: "demo_user"
    password: "Demo1234!"
  }) {
    accessToken
    refreshToken
    user {
      id
      email
      username
      globalRole
      verified
    }
  }
}
```

### 1.2 Login como usuario regular

```graphql
mutation Login {
  login(input: {
    email: "javier.moreno@gmail.com"
    password: "User1234!"
    deviceType: "web"
    deviceName: "Demo Browser"
  }) {
    accessToken
    refreshToken
    user {
      id
      email
      username
      globalRole
      companyRoles {
        companyId
        role
      }
    }
  }
}
```

### 1.3 Login como Company Admin (manager)

```graphql
mutation LoginManager {
  login(input: {
    email: "carlos.garcia@nochesdeverano.es"
    password: "Admin123!"
    deviceType: "web"
    deviceName: "Demo Browser"
  }) {
    accessToken
    refreshToken
    user {
      id
      email
      username
      globalRole
      companyRoles {
        companyId
        role
        company {
          id
          name
        }
      }
    }
  }
}
```

### 1.4 Login como SUPERADMIN

```graphql
mutation LoginAdmin {
  login(input: {
    email: "admin@zeny.app"
    password: "Admin123!"
    deviceType: "web"
    deviceName: "Demo Browser"
  }) {
    accessToken
    refreshToken
    user {
      id
      email
      username
      globalRole
    }
  }
}
```

### 1.5 Refresh Token

```graphql
mutation RefreshToken {
  refreshToken(refreshToken: "<refreshToken_obtenido_en_login>") {
    accessToken
    refreshToken
    user {
      id
      email
    }
  }
}
```

### 1.6 Usuario actual (requiere auth)

```graphql
query CurrentUser {
  currentUser {
    id
    email
    username
    phone
    phoneVerified
    avatarUrl
    language
    theme
    globalRole
    companyRoles {
      companyId
      role
      company {
        id
        name
      }
    }
    notificationPreferences {
      email
      push
      sms
    }
    createdAt
  }
}
```

### 1.7 Logout (requiere auth)

```graphql
mutation Logout {
  logout
}
```

---

## 2. Explorar Eventos (público / usuario autenticado)

### 2.1 Listar eventos públicos

```graphql
query EventosPublicos {
  events(first: 10) {
    edges {
      node {
        id
        title
        description
        category
        tags
        startDate
        endDate
        visibility
        companyId
        venueId
      }
      cursor
    }
    pageInfo {
      hasNextPage
      endCursor
    }
  }
}
```

### 2.2 Buscar eventos por texto

```graphql
query BuscarEventos {
  events(search: "festival", first: 5) {
    edges {
      node {
        id
        title
        description
        category
        startDate
        endDate
      }
    }
    pageInfo {
      hasNextPage
    }
  }
}
```

### 2.3 Filtrar eventos por categoría

```graphql
query EventosPorCategoria {
  events(
    filter: { category: "music" }
    first: 10
  ) {
    edges {
      node {
        id
        title
        category
        startDate
        endDate
        visibility
      }
    }
  }
}
```

### 2.4 Obtener un evento por ID

```graphql
query EventoDetalle {
  event(id: "<event_id>") {
    id
    title
    description
    category
    tags
    startDate
    endDate
    visibility
    companyId
    venueId
  }
}
```

### 2.5 Tipos de entrada de un evento

```graphql
query TiposEntrada {
  eventTicketTypes(eventId: "<event_id>") {
    id
    name
    description
    price
    currency
    quantity
    soldCount
    available
    saleStart
    saleEnd
  }
}
```

---

## 3. Compra de Entradas (requiere auth como usuario)

### 3.1 Comprar entradas

> **Nota:** Usar el `accessToken` del usuario `javier.moreno@gmail.com`.
> Obtener `ticketTypeId` del query `eventTicketTypes` anterior.

```graphql
mutation ComprarEntradas {
  purchaseTickets(input: {
    eventId: "<event_id>"
    items: [
      { ticketTypeId: "<ticket_type_id>", quantity: 2 }
    ]
  }) {
    id
    totalAmount
    currency
    status
    clientSecret
    expiresAt
    tickets {
      id
      status
      qrCodeHash
    }
    event {
      id
      title
    }
  }
}
```

### 3.2 Mis pedidos

```graphql
query MisPedidos {
  myOrders(limit: 10) {
    id
    totalAmount
    currency
    status
    paymentProvider
    tickets {
      id
      status
      ticketType {
        name
        price
      }
    }
    event {
      id
      title
    }
    insertedAt
  }
}
```

### 3.3 Mis entradas

```graphql
query MisEntradas {
  myTickets(first: 10) {
    edges {
      node {
        id
        title
        startDate
        endDate
      }
    }
  }
}
```

### 3.4 Detalle de una entrada

```graphql
query DetalleEntrada {
  ticket(id: "<ticket_id>") {
    id
    status
    qrCodeHash
    validatedAt
    validatedBy
    ticketType {
      name
      price
      currency
    }
    event {
      id
      title
      startDate
    }
    insertedAt
  }
}
```

---

## 4. Gestión de Empresa y Eventos (requiere auth como manager)

> **Nota:** Usar el `accessToken` de `carlos.garcia@nochesdeverano.es`.

### 4.1 Mi empresa

```graphql
query MiEmpresa {
  myCompany {
    id
    name
    description
    contactEmail
    website
    logoUrl
  }
}
```

### 4.2 Mis empresas (todas)

```graphql
query MisEmpresas {
  myCompanies {
    id
    name
    description
    contactEmail
  }
}
```

### 4.3 Eventos de mi empresa (incluye drafts)

```graphql
query EventosMiEmpresa {
  myCompanyEvents(first: 20) {
    edges {
      node {
        id
        title
        startDate
        endDate
        visibility
        category
      }
    }
    pageInfo {
      hasNextPage
      endCursor
    }
  }
}
```

### 4.4 Crear un venue

```graphql
mutation CrearVenue {
  createVenue(
    companyId: "<company_id>"
    input: {
      name: "Sala Demo TFG"
      address: "Calle Universidad 1, Madrid"
      capacity: 500
      layoutType: GENERAL_ADMISSION
      latitude: 40.4168
      longitude: -3.7038
    }
  ) {
    id
    name
    address
    capacity
    layoutType
  }
}
```

### 4.5 Crear un evento

```graphql
mutation CrearEvento {
  createEvent(
    companyId: "<company_id>"
    input: {
      title: "Evento Demo TFG"
      description: "Evento creado en vivo durante la presentación"
      category: "demo"
      tags: ["tfg", "demo", "live"]
      startDate: "2025-09-15T20:00:00Z"
      endDate: "2025-09-16T02:00:00Z"
      venueId: "<venue_id>"
    }
  ) {
    id
    title
    description
    visibility
    startDate
    endDate
    category
    tags
  }
}
```

### 4.6 Publicar un evento

```graphql
mutation PublicarEvento {
  publishEvent(eventId: "<event_id>") {
    id
    title
    visibility
  }
}
```

### 4.7 Crear tipo de entrada para un evento

```graphql
mutation CrearTipoEntrada {
  createTicketType(
    eventId: "<event_id>"
    input: {
      name: "General"
      description: "Entrada general"
      price: 2500
      currency: "EUR"
      quantity: 200
      saleStart: "2025-07-01T00:00:00Z"
      saleEnd: "2025-09-15T18:00:00Z"
    }
  ) {
    id
    name
    price
    currency
    quantity
    available
  }
}
```

### 4.8 Crear scanner token para un evento

```graphql
mutation CrearScannerToken {
  createScannerToken(
    eventId: "<event_id>"
    input: {
      label: "Puerta Principal"
      entranceZone: "main_entrance"
      validFrom: "2025-09-15T18:00:00Z"
      validUntil: "2025-09-16T04:00:00Z"
    }
  ) {
    scannerToken {
      id
      label
      entranceZone
      validFrom
      validUntil
    }
    rawToken
  }
}
```

### 4.9 Ver scanner tokens de un evento

```graphql
query ScannerTokens {
  scannerTokens(eventId: "<event_id>") {
    id
    label
    entranceZone
    validFrom
    validUntil
    revokedAt
    scanCount
    lastUsedAt
  }
}
```

### 4.10 Ver logs de escaneo

```graphql
query LogsEscaneo {
  scanLogs(eventId: "<event_id>", limit: 20) {
    id
    ticketId
    result
    method
    scannedAt
    syncedAt
  }
}
```

---

## 5. Administración (requiere auth como SUPERADMIN)

> **Nota:** Usar el `accessToken` de `admin@zeny.app`.

### 5.1 Listar usuarios

```graphql
query ListarUsuarios {
  users(first: 20) {
    edges {
      node {
        id
        email
        username
        globalRole
        verified
        createdAt
      }
      cursor
    }
    pageInfo {
      hasNextPage
      endCursor
    }
  }
}
```

### 5.2 Buscar usuarios

```graphql
query BuscarUsuarios {
  users(search: "garcia", first: 10) {
    edges {
      node {
        id
        email
        username
        globalRole
      }
    }
  }
}
```

### 5.3 Listar empresas

```graphql
query ListarEmpresas {
  companies(first: 20) {
    edges {
      node {
        id
        name
        contactEmail
        website
      }
      cursor
    }
    pageInfo {
      hasNextPage
      endCursor
    }
  }
}
```

### 5.4 Audit logs

```graphql
query AuditLogs {
  auditLogs(limit: 20) {
    entries {
      id
      userId
      action
      resourceType
      resourceId
      metadata
      insertedAt
    }
    totalCount
  }
}
```

### 5.5 Audit logs filtrados por acción

```graphql
query AuditLogsFiltrados {
  auditLogs(
    action: "user.login"
    limit: 10
  ) {
    entries {
      id
      userId
      action
      resourceType
      metadata
      insertedAt
    }
    totalCount
  }
}
```

### 5.6 Audit logs por usuario

```graphql
query AuditLogsPorUsuario {
  auditLogs(userId: "<user_id>", limit: 10) {
    entries {
      id
      action
      resourceType
      resourceId
      metadata
      insertedAt
    }
    totalCount
  }
}
```

---

## 6. Scanner — Endpoints REST

Los endpoints del scanner son **REST** (no GraphQL). Usar `curl`, Postman, o la pestaña de red del navegador.

### 6.1 Activar scanner

```bash
curl -X POST http://localhost:4000/api/scanner/activate \
  -H "Content-Type: application/json" \
  -d '{
    "token": "<raw_token_del_createScannerToken>",
    "deviceId": "demo-device-001"
  }'
```

**Respuesta esperada:**

```json
{
  "encryptedCache": "...(base64)...",
  "channelToken": "...",
  "eventMeta": {
    "eventId": "...",
    "eventName": "Nombre del Evento",
    "tokenLabel": "Puerta Principal",
    "entranceZone": "main_entrance"
  }
}
```

### 6.2 Verificar ticket (escaneo online)

```bash
curl -X POST http://localhost:4000/api/scanner/verify \
  -H "Content-Type: application/json" \
  -H "X-Scanner-Token: <raw_token>" \
  -d '{
    "qrPayload": "{\"ticketId\": \"<ticket_id>\", \"eventId\": \"<event_id>\", \"totp\": \"<totp_actual_del_qr>\"}"
  }'
```

**Respuestas posibles:**

```json
{ "result": "valid", "ticket": { "id": "...", "status": "used", "validatedAt": "..." } }
{ "result": "already_used" }
{ "result": "invalid" }
```

### 6.3 Sincronizar escaneos offline

```bash
curl -X POST http://localhost:4000/api/scanner/sync \
  -H "Content-Type: application/json" \
  -H "X-Scanner-Token: <raw_token>" \
  -d '{
    "scans": [
      {
        "ticketId": "<ticket_id>",
        "eventId": "<event_id>",
        "scannedAt": "2025-09-15T21:30:00Z",
        "deviceId": "demo-device-001"
      }
    ]
  }'
```

### 6.4 Refrescar caché

```bash
curl -X GET http://localhost:4000/api/scanner/cache/refresh \
  -H "X-Scanner-Token: <raw_token>"
```

---

## 7. Flujo Completo de Demo (paso a paso)

Orden recomendado para la presentación:

1. **Login como usuario** → query `Login` (1.2)
2. **Explorar eventos** → query `EventosPublicos` (2.1)
3. **Buscar eventos** → query `BuscarEventos` (2.2)
4. **Ver tipos de entrada** → query `TiposEntrada` (2.5)
5. **Comprar entradas** → mutation `ComprarEntradas` (3.1)
6. **Ver mis pedidos** → query `MisPedidos` (3.2)
7. **Login como manager** → mutation `LoginManager` (1.3)
8. **Ver eventos de mi empresa** → query `EventosMiEmpresa` (4.3)
9. **Crear scanner token** → mutation `CrearScannerToken` (4.8)
10. **Activar scanner** → REST `POST /api/scanner/activate` (6.1)
11. **Verificar ticket** → REST `POST /api/scanner/verify` (6.2)
12. **Login como admin** → mutation `LoginAdmin` (1.4)
13. **Listar usuarios** → query `ListarUsuarios` (5.1)
14. **Ver audit logs** → query `AuditLogs` (5.4)

---

## Notas

- Los IDs (`<event_id>`, `<ticket_type_id>`, etc.) se obtienen de las respuestas anteriores.
- El `clientSecret` de Stripe en `purchaseTickets` solo aparece si Stripe está configurado.
- Los precios están en **céntimos** (2500 = 25.00 EUR).
- GraphiQL está disponible en `http://localhost:4000/graphiql`.
- Para configurar headers en GraphiQL, usar el panel "HTTP Headers" en la parte inferior.
