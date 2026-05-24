# Documento de Diseño: Mobile Apps Rewrite

> [!NOTE]
> **UNIFIED BRANDING & DESIGN SYSTEM UPDATE**
> This design specification has been updated to incorporate the **Liquid Glass Neon** visual identity and the usage of the shared package **`@zeny/mobile-ui`**, aligning with the platform specs defined in [unified-web-platform-redesign/design.md](file:///c:/Users/sellm/Documents/ZENY/.kiro/specs/unified-web-platform-redesign/design.md).
> All layout components and visual tokens (blurs, neon accents, panel highlights) MUST be imported from `@zeny/mobile-ui`.

## Overview

Reescritura completa de las aplicaciones móviles **mobile-user** (ZENY) y **mobile-manager** (ZENY Manager) sobre Expo SDK 55, React Native 0.83 y Expo Router v4. El objetivo es alinear ambas apps con el backend completado (Fase 16) e implementar todos los flujos pendientes: compra de entradas con Stripe Payment Sheet, códigos QR dinámicos con TOTP rotativo cada 30s, escáner offline con caché cifrada AES-256-GCM, comunicación en tiempo real vía Phoenix Channels, OAuth2 (Google + Apple), notificaciones push, i18n (ES/EN), y una UX profesional con animaciones y feedback háptico, adoptando la identidad visual **Liquid Glass Neon** mediante la librería **`@zeny/mobile-ui`**. Este diseño cubre la arquitectura de alto nivel (diagramas, interfaces, modelos de datos) y el diseño de bajo nivel (algoritmos, stores, esquemas SQLite, integración Stripe/Phoenix).


## Architecture

```mermaid
graph TD
    subgraph "Apps Móviles"
        MU[mobile-user<br/>ZENY Consumer]
        MM[mobile-manager<br/>ZENY Manager]
    end

    subgraph "Paquetes Compartidos"
        AC[@zeny/api-client<br/>Apollo + CodeGen]
        TP[@zeny/totp<br/>Crypto + Hash Cache]
        TY[@zeny/types<br/>Enums + Interfaces]
    end

    subgraph "Backend Phoenix"
        GQL[GraphQL API<br/>Absinthe]
        REST[Scanner REST API<br/>X-Scanner-Token]
        WS[Phoenix Channels<br/>WebSocket]
        STRIPE_WH[Stripe Webhooks]
    end

    subgraph "Servicios Externos"
        STRIPE[Stripe Payment Sheet]
        PUSH[Expo Push Service]
        OAUTH[Google / Apple OAuth]
    end

    MU --> AC
    MU --> TY
    MM --> AC
    MM --> TP
    MM --> TY

    AC --> GQL
    MM --> REST
    MM --> WS
    MU --> STRIPE
    MU --> PUSH
    MU --> OAUTH
    MM --> PUSH

    GQL --> STRIPE_WH
```

## Diagrama de Flujo de Autenticación

```mermaid
sequenceDiagram
    participant U as Usuario
    participant App as Mobile App
    participant SS as SecureStore
    participant API as Phoenix GraphQL

    U->>App: Abre la app
    App->>SS: getItemAsync(access_token)
    alt Token existe
        App->>API: currentUser (Bearer token)
        alt Token válido
            API-->>App: User data
            App->>U: Pantalla principal
        else Token expirado
            API-->>App: UNAUTHENTICATED error
            App->>SS: getItemAsync(refresh_token)
            App->>API: refreshToken mutation
            API-->>App: Nuevos tokens
            App->>SS: setItemAsync(access_token, refresh_token)
            App->>API: Retry operación original
            API-->>App: User data
        end
    else No hay token
        App->>U: Pantalla login/register
        U->>App: Credenciales / OAuth
        App->>API: login / loginWithOAuth
        API-->>App: accessToken + refreshToken
        App->>SS: setItemAsync(tokens)
        App->>U: Pantalla principal
    end
```

## Diagrama de Compra de Entradas (mobile-user)

```mermaid
sequenceDiagram
    participant U as Usuario
    participant App as mobile-user
    participant API as GraphQL API
    participant Stripe as Stripe

    U->>App: Selecciona tipo + cantidad
    App->>API: purchaseTickets(eventId, items[])
    API->>Stripe: PaymentIntent.create(amount, currency)
    Stripe-->>API: clientSecret + paymentIntentId
    API-->>App: orderId + clientSecret + status:PENDING

    App->>Stripe: presentPaymentSheet(clientSecret)
    U->>Stripe: Introduce datos de pago
    Stripe-->>App: PaymentSheet result (completed)

    Note over Stripe,API: Webhook payment_intent.succeeded
    Stripe->>API: POST /webhooks/stripe
    API->>API: Confirma orden, genera tickets + QR hashes

    App->>API: poll order(orderId) cada 2s
    API-->>App: status:COMPLETED + tickets[]
    App->>U: Pantalla confirmación con entradas
```

## Diagrama del Modo Escáner (mobile-manager)

```mermaid
sequenceDiagram
    participant Staff as Personal Puerta
    participant App as mobile-manager
    participant SS as SecureStore + SQLite
    participant API as Scanner REST
    participant CH as Phoenix Channel

    Staff->>App: Introduce token (ej: "DOOR1")
    App->>API: POST /api/scanner/activate
    API-->>App: encryptedCache + channelToken + eventMeta
    App->>SS: Guarda cache cifrada
    App->>CH: Conecta scanner:EVENT_ID

    loop Cada escaneo QR
        Staff->>App: Apunta cámara al QR
        App->>App: Decodifica QR → {ticketId, eventId, totp}
        alt Online
            App->>API: POST /api/scanner/verify
            API-->>App: valid | already_used | invalid
        else Offline
            App->>SS: Descifra cache → busca hash
            App->>SS: Comprueba used_tickets SQLite
            App->>SS: Registra en used_tickets + pending_scans
        end
        App->>Staff: Pantalla resultado (verde/rojo/naranja)
    end

    Note over CH,App: Eventos en tiempo real
    CH-->>App: ticket:invalidated → parchea cache
    CH-->>App: ticket:added → añade entrada
    CH-->>App: token:revoked → sale del modo escáner
```

## Components and Interfaces

### Estructura de Navegación — mobile-user

```
app/
├── _layout.tsx                    # Root: Apollo + Stripe + Auth + i18n providers
├── (tabs)/
│   ├── _layout.tsx                # Tab bar: Inicio, Buscar, Entradas, Perfil
│   ├── index.tsx                  # Home: eventos destacados + próximos
│   ├── search.tsx                 # Búsqueda con Meilisearch
│   ├── tickets.tsx                # Mis entradas (lista)
│   └── profile.tsx                # Perfil + ajustes
├── auth/
│   ├── _layout.tsx                # Stack sin tabs
│   ├── login.tsx                  # Email/password + OAuth buttons
│   └── register.tsx               # Registro + OAuth
├── onboarding/
│   └── index.tsx                  # Onboarding primera vez
├── event/
│   └── [id]/
│       ├── index.tsx              # Detalle evento
│       └── purchase.tsx           # Selección entradas + Stripe Payment Sheet
├── purchase/
│   └── [orderId]/
│       └── confirmation.tsx       # Polling + confirmación
├── ticket/
│   └── [id]/
│       └── index.tsx              # QR dinámico TOTP (rota cada 30s)
├── marketplace/
│   └── index.tsx                  # Explorar por categorías
└── artist/
    └── [id]/
        └── index.tsx              # Perfil artista/promotor
```

### Estructura de Navegación — mobile-manager

```
app/
├── _layout.tsx                    # Root: Apollo + Auth + i18n providers
├── (tabs)/
│   ├── _layout.tsx                # Tab bar: Eventos, Empresa, Escáner, Perfil
│   ├── index.tsx                  # Dashboard: eventos + stats rápidos
│   ├── company.tsx                # Mi empresa + managers
│   ├── scanner.tsx                # Entrada al modo escáner
│   └── profile.tsx                # Perfil + ajustes
├── auth/
│   ├── _layout.tsx
│   └── login.tsx                  # Login (solo managers)
├── event/
│   ├── create.tsx                 # Crear evento (con venue picker)
│   └── [id]/
│       ├── index.tsx              # Detalle evento + edición inline
│       ├── tickets.tsx            # Gestión tipos de entrada
│       ├── scanners.tsx           # Gestión tokens escáner
│       └── stats.tsx              # Estadísticas del evento
├── (scanner)/
│   ├── _layout.tsx                # Layout fullscreen sin tabs
│   ├── activate.tsx               # Introducir token escáner
│   └── scan.tsx                   # Cámara + resultados
└── (manager)/
    ├── settings/
    │   └── index.tsx              # Ajustes avanzados
    └── events/
        └── index.tsx              # Lista completa de eventos
```

## Data Models

### Interfaces Core (TypeScript)

```typescript
// Estado de autenticación compartido entre ambas apps
interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  loginWithOAuth: (provider: 'google' | 'apple', idToken: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshTokens: () => Promise<boolean>;
}

// Ticket con QR dinámico (mobile-user)
interface TicketDisplay {
  id: string;
  eventId: string;
  eventName: string;
  eventDate: string;
  venueName: string;
  tierName: string;
  status: 'ACTIVE' | 'USED' | 'CANCELLED' | 'EXPIRED';
  qrPayload: string;       // JSON: {ticketId, eventId, totp}
  totpSecret: string;       // Base32 secret para generar TOTP
  holderName: string;
  seat?: string;
  purchasedAt: string;
}

// Orden de compra
interface PurchaseOrder {
  id: string;
  eventId: string;
  status: 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED' | 'CANCELLED';
  totalAmount: number;
  currency: string;
  clientSecret: string;     // Stripe PaymentIntent clientSecret
  items: OrderItem[];
  tickets?: TicketDisplay[];
  createdAt: string;
}

interface OrderItem {
  ticketTypeId: string;
  ticketTypeName: string;
  quantity: number;
  unitPrice: number;
}
```

### Modelo del Escáner (mobile-manager)

```typescript
// Cache descifrada en memoria (nunca persiste en claro)
interface DecryptedCache {
  eventId: string;
  eventName: string;
  venueLabel: string;
  tokenLabel: string;
  tokenPrefix: string;
  entranceZone?: string | null;
  entries: TicketHashEntry[];
  generatedAt: string;
  validUntil: string;
  schemaVersion: string;
  pepper: string;           // Solo accesible tras descifrado AES-256-GCM
}

interface TicketHashEntry {
  hash: string;             // SHA-256(ticketId + eventId + pepper)
  tierName: string;
  holderName: string;
  seat?: string;
  isTransferred: boolean;
}

// Estado del escáner (Zustand store)
interface ScannerState {
  meta: ScannerMeta | null;
  cache: DecryptedCache | null;
  lastResult: ScanResult;
  connectivity: 'online' | 'degraded' | 'offline';
  pendingCount: number;
  scannedCount: number;
  initialising: boolean;
  channel: ScannerChannelHandle | null;
}

type ScanResult =
  | { kind: 'idle' }
  | { kind: 'valid'; tierName: string; holderName: string; offline: boolean }
  | { kind: 'already_used'; tierName?: string; holderName?: string; scannedAt: string }
  | { kind: 'invalid'; reason: string }
  | { kind: 'not_in_cache' };
```

### Esquema SQLite (Escáner Offline)

```sql
-- Registro de tickets ya escaneados (evita doble validación offline)
CREATE TABLE IF NOT EXISTS used_tickets (
  hash       TEXT PRIMARY KEY,
  ticket_id  TEXT NOT NULL,
  event_id   TEXT NOT NULL,
  scanned_at TEXT NOT NULL
);

-- Cola de sincronización pendiente
CREATE TABLE IF NOT EXISTS pending_scans (
  id         TEXT PRIMARY KEY,
  hash       TEXT NOT NULL,
  ticket_id  TEXT NOT NULL,
  event_id   TEXT NOT NULL,
  token_id   TEXT,
  device_id  TEXT NOT NULL,
  scanned_at TEXT NOT NULL,
  result     TEXT NOT NULL CHECK(result IN ('valid','already_used','not_in_cache')),
  synced     INTEGER NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS idx_pending_unsynced ON pending_scans(synced) WHERE synced = 0;
```

## Pseudocódigo Algorítmico con Especificaciones Formales

### Algoritmo: Generación de QR Dinámico con TOTP (mobile-user)

```typescript
/**
 * Genera el payload QR que rota cada 30 segundos.
 * El TOTP se calcula con HMAC-SHA1 según RFC 6238.
 *
 * Precondiciones:
 *   - ticket.totpSecret es un string Base32 válido no vacío
 *   - ticket.id y ticket.eventId son UUIDs válidos
 *
 * Postcondiciones:
 *   - Retorna un JSON string con {ticketId, eventId, totp}
 *   - totp es un código de 6 dígitos válido para la ventana temporal actual
 *   - El mismo input en la misma ventana de 30s produce el mismo output
 *
 * Invariante de bucle (timer):
 *   - Se recalcula exactamente al inicio de cada ventana de 30s
 *   - El intervalo restante nunca excede 30000ms
 */
function generateDynamicQR(ticket: TicketDisplay): string {
  const timeStep = Math.floor(Date.now() / 30000);
  const secretBytes = base32Decode(ticket.totpSecret);
  const totp = computeHOTP(secretBytes, timeStep); // RFC 4226

  return JSON.stringify({
    ticketId: ticket.id,
    eventId: ticket.eventId,
    totp: totp.padStart(6, '0'),
  });
}

/**
 * Hook que gestiona la rotación automática del QR.
 * Recalcula al inicio de cada ventana de 30s para sincronizar
 * con la tolerancia del servidor (±1 ventana = 60s).
 */
function useRotatingQR(ticket: TicketDisplay): { qrData: string; secondsLeft: number } {
  const [qrData, setQrData] = useState(() => generateDynamicQR(ticket));
  const [secondsLeft, setSecondsLeft] = useState(30 - (Math.floor(Date.now() / 1000) % 30));

  useEffect(() => {
    const interval = setInterval(() => {
      const now = Date.now();
      const remaining = 30 - (Math.floor(now / 1000) % 30);
      setSecondsLeft(remaining);

      if (remaining === 30) {
        setQrData(generateDynamicQR(ticket));
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [ticket.totpSecret]);

  return { qrData, secondsLeft };
}
```

### Algoritmo: Validación de Escaneo (mobile-manager)

```typescript
/**
 * Árbol de decisión principal del escáner.
 *
 * Precondiciones:
 *   - Scanner activado (meta !== null, cache !== null)
 *   - qrPayload es un string no vacío decodificado de la cámara
 *
 * Postcondiciones:
 *   - Retorna un ScanResult que refleja el estado real del ticket
 *   - Si valid: el ticket queda registrado en used_tickets (SQLite)
 *   - Si offline valid: se encola en pending_scans para sync posterior
 *   - Toda operación genera un registro de auditoría local
 *
 * Invariantes:
 *   - Un ticket válido escaneado dos veces siempre retorna already_used en la segunda
 *   - El hash computado es determinista: mismo input → mismo hash
 *   - La cache nunca se modifica excepto por eventos del Phoenix Channel
 */
async function scan(qrPayload: string): Promise<ScanResult> {
  // 1. Parsear QR
  const parsed = tryParseQr(qrPayload);
  if (!parsed) return { kind: 'invalid', reason: 'malformed_qr' };
  if (parsed.eventId !== meta.eventId) return { kind: 'invalid', reason: 'wrong_event' };

  // 2. Decidir ruta según conectividad
  if (connectivity === 'online') {
    return await onlineValidation(parsed, qrPayload);
  } else {
    return await offlineValidation(parsed);
  }
}

async function onlineValidation(parsed: QrPayload, raw: string): Promise<ScanResult> {
  try {
    const response = await verifyScan(scannerToken, raw);
    // POST /api/scanner/verify valida: hash + TOTP + not-used
    if (response.result === 'valid') {
      await recordUsedLocally(parsed);
      return { kind: 'valid', tierName: response.tierName, holderName: response.holderName, offline: false };
    }
    if (response.result === 'already_used') {
      return { kind: 'already_used', scannedAt: response.scannedAt };
    }
    return { kind: 'invalid', reason: 'rejected' };
  } catch (error) {
    if (isNetworkError(error) || isServerError(error)) {
      setConnectivity('degraded');
      return await offlineValidation(parsed); // Fallback graceful
    }
    if (isAuthError(error)) {
      await deactivate(); // Token revocado
      return { kind: 'invalid', reason: 'token_revoked' };
    }
    throw error;
  }
}

async function offlineValidation(parsed: QrPayload): Promise<ScanResult> {
  // Computar hash: SHA-256(ticketId + eventId + pepper)
  const hash = computeTicketHash(parsed.ticketId, parsed.eventId, cache.pepper);

  // Buscar en cache local
  const entry = cache.entries.find(e => e.hash === hash);
  if (!entry) return { kind: 'not_in_cache' };

  // Comprobar si ya fue escaneado
  const used = await findUsed(hash);
  if (used) {
    return { kind: 'already_used', tierName: entry.tierName, holderName: entry.holderName, scannedAt: used.scannedAt };
  }

  // Registrar como usado + encolar para sync
  await recordUsed({ hash, ticketId: parsed.ticketId, eventId: parsed.eventId, scannedAt: now() });
  await enqueueScan({ id: uuid(), hash, ...parsed, result: 'valid', synced: false });

  return { kind: 'valid', tierName: entry.tierName, holderName: entry.holderName, offline: true };
}
```

### Algoritmo: Descifrado de Cache AES-256-GCM

```typescript
/**
 * Descifra el blob de cache recibido del servidor.
 * Replica Zeny.Tickets.CacheCrypto en el cliente.
 *
 * Precondiciones:
 *   - envelopeJson es un JSON válido con campos {v, iv, ct, tag}
 *   - rawToken es el token escáner en texto plano (max 8 chars)
 *   - masterKey es una clave de 32 bytes almacenada en SecureStore
 *
 * Postcondiciones:
 *   - Retorna DecryptedCache con el pepper incluido
 *   - Si la autenticación GCM falla, lanza error (cache corrupta o key incorrecta)
 *   - El pepper nunca se persiste fuera de memoria
 *
 * Seguridad:
 *   - HKDF-SHA256 deriva una clave única por token desde la master key
 *   - AAD ("zeny-scanner-cache-v1") previene reutilización del ciphertext
 *   - IV único por cifrado previene ataques de repetición
 */
function decryptCache(envelopeJson: string, rawToken: string, masterKey: Uint8Array): DecryptedCache {
  const envelope = JSON.parse(envelopeJson); // {v: "1", iv, ct, tag}
  assert(envelope.v === '1', 'Unsupported schema version');

  const iv = base64ToBytes(envelope.iv);
  const ct = base64ToBytes(envelope.ct);
  const tag = base64ToBytes(envelope.tag);

  // Derivar clave: HKDF-SHA256(masterKey, salt, info=TOKEN_UPPER, 32 bytes)
  const key = hkdf(sha256, masterKey, SALT, normalize(rawToken), 32);

  // Descifrar con AES-256-GCM (ct||tag concatenados para @noble/ciphers)
  const cipherWithTag = concat(ct, tag);
  const aead = gcm(key, iv, AAD);
  const plaintext = aead.decrypt(cipherWithTag);

  return JSON.parse(decode(plaintext)) as DecryptedCache;
}
```

### Algoritmo: Flujo de Compra con Stripe Payment Sheet

```typescript
/**
 * Orquesta el flujo completo de compra de entradas.
 *
 * Precondiciones:
 *   - Usuario autenticado con tokens válidos
 *   - eventId existe y tiene ticket types disponibles
 *   - items[] tiene al menos 1 elemento con quantity > 0
 *   - Stripe SDK inicializado (no Expo Go)
 *
 * Postcondiciones:
 *   - Si éxito: orden en estado COMPLETED con tickets generados
 *   - Si fallo de pago: orden en estado FAILED, no se generan tickets
 *   - Si cancelación: orden en estado CANCELLED
 *   - El stock se reserva atómicamente durante 15 minutos
 *
 * Invariantes:
 *   - No se cobra al usuario sin confirmación explícita en Payment Sheet
 *   - El polling se detiene tras COMPLETED, FAILED, o timeout (60s)
 */
async function purchaseTickets(eventId: string, items: OrderItem[]): Promise<PurchaseOrder> {
  // 1. Crear orden en backend (reserva stock 15 min)
  const { data } = await apolloClient.mutate({
    mutation: PURCHASE_TICKETS_MUTATION,
    variables: { eventId, items: items.map(i => ({ ticketTypeId: i.ticketTypeId, quantity: i.quantity })) },
  });
  const order = data.purchaseTickets;

  // 2. Presentar Stripe Payment Sheet
  const { initPaymentSheet, presentPaymentSheet } = useStripe();
  await initPaymentSheet({
    paymentIntentClientSecret: order.clientSecret,
    merchantDisplayName: 'ZENY',
    style: 'automatic', // Respeta dark/light mode
    returnURL: 'zeny://purchase/return',
  });

  const { error } = await presentPaymentSheet();
  if (error) {
    if (error.code === 'Canceled') return { ...order, status: 'CANCELLED' };
    throw new PurchaseError(error.message);
  }

  // 3. Polling hasta confirmación del webhook
  return await pollOrderStatus(order.id, { maxAttempts: 30, intervalMs: 2000 });
}

async function pollOrderStatus(orderId: string, opts: PollOptions): Promise<PurchaseOrder> {
  for (let i = 0; i < opts.maxAttempts; i++) {
    const { data } = await apolloClient.query({
      query: ORDER_STATUS_QUERY,
      variables: { orderId },
      fetchPolicy: 'network-only',
    });
    if (data.order.status === 'COMPLETED' || data.order.status === 'FAILED') {
      return data.order;
    }
    await sleep(opts.intervalMs);
  }
  throw new PurchaseError('Timeout esperando confirmación de pago');
}
```

## Funciones Clave con Especificaciones Formales

### Apollo Client — Configuración con Silent Refresh

```typescript
/**
 * Configura Apollo Client para ambas apps móviles.
 *
 * Precondiciones:
 *   - EXPO_PUBLIC_API_URL definida en .env
 *   - expo-secure-store disponible (no web)
 *
 * Postcondiciones:
 *   - Todas las requests autenticadas incluyen Bearer token
 *   - UNAUTHENTICATED errors disparan refresh automático
 *   - Refresh fallido limpia tokens y redirige a login
 *   - Cache normalizada por __typename + id
 */
function createApolloClient(): ApolloClient<NormalizedCacheObject> {
  const httpLink = new HttpLink({ uri: `${API_URL}/graphql` });

  const authLink = new ApolloLink((operation, forward) => {
    return new Observable(observer => {
      SecureStore.getItemAsync('zeny_access_token').then(token => {
        if (token) {
          operation.setContext({
            headers: { authorization: `Bearer ${token}` },
          });
        }
        forward(operation).subscribe(observer);
      });
    });
  });

  const refreshLink = onError(({ graphQLErrors, operation, forward }) => {
    const isUnauth = graphQLErrors?.some(e => e.extensions?.code === 'UNAUTHENTICATED');
    if (!isUnauth) return;

    return new Observable(observer => {
      refreshTokens()
        .then(success => {
          if (!success) {
            observer.error(new Error('Session expired'));
            return;
          }
          // Retry con nuevo token
          forward(operation).subscribe(observer);
        })
        .catch(() => observer.error(new Error('Refresh failed')));
    });
  });

  return new ApolloClient({
    link: from([refreshLink, authLink, httpLink]),
    cache: new InMemoryCache({
      typePolicies: {
        Query: {
          fields: {
            events: relayStylePagination(['search', 'visibility']),
            myTickets: relayStylePagination(),
            myCompanyEvents: relayStylePagination(['filter']),
          },
        },
      },
    }),
    defaultOptions: {
      watchQuery: { fetchPolicy: 'cache-and-network' },
    },
  });
}
```

### Zustand Stores

```typescript
// ─── Auth Store (compartido ambas apps) ───────────────────────────────────────
interface AuthStore {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  isHydrated: boolean;

  hydrate: () => Promise<void>;          // Lee tokens de SecureStore al arrancar
  login: (email: string, password: string) => Promise<void>;
  loginWithOAuth: (provider: 'google' | 'apple', idToken: string) => Promise<void>;
  register: (input: RegisterInput) => Promise<void>;
  logout: () => Promise<void>;
  refreshTokens: () => Promise<boolean>;  // true si refresh exitoso
  updateProfile: (input: Partial<User>) => void;
}

// ─── Tickets Store (mobile-user) ──────────────────────────────────────────────
interface TicketsStore {
  tickets: TicketDisplay[];
  isLoading: boolean;
  error: string | null;

  fetchTickets: () => Promise<void>;
  getTicket: (id: string) => TicketDisplay | undefined;
  refreshAfterPurchase: () => Promise<void>;
}

// ─── Purchase Store (mobile-user) ─────────────────────────────────────────────
interface PurchaseStore {
  currentOrder: PurchaseOrder | null;
  selectedItems: Map<string, number>;  // ticketTypeId → quantity
  isProcessing: boolean;
  error: string | null;

  setQuantity: (ticketTypeId: string, qty: number) => void;
  initiatePurchase: (eventId: string) => Promise<PurchaseOrder>;
  confirmPayment: () => Promise<void>;
  pollStatus: () => Promise<void>;
  reset: () => void;
}

// ─── Scanner Store (mobile-manager) — ya implementado ─────────────────────────
// Ver lib/scanner/store.ts — useScanner con:
// activate, deactivate, scan, syncPending, refreshCacheNow, setConnectivity

// ─── UI Store (compartido) ────────────────────────────────────────────────────
interface UIStore {
  theme: 'light' | 'dark' | 'system';
  locale: 'es' | 'en';
  hapticEnabled: boolean;
  soundEnabled: boolean;

  setTheme: (theme: UIStore['theme']) => void;
  setLocale: (locale: UIStore['locale']) => void;
  toggleHaptic: () => void;
  toggleSound: () => void;
}
```

### Phoenix Channel — Integración Cliente

```typescript
/**
 * Conecta al canal scanner:EVENT_ID para recibir actualizaciones en tiempo real.
 *
 * Precondiciones:
 *   - channelToken válido (obtenido en /api/scanner/activate)
 *   - eventId corresponde al evento del token activo
 *   - WebSocket URL configurada (EXPO_PUBLIC_WS_URL)
 *
 * Postcondiciones:
 *   - Canal unido exitosamente → handlers registrados
 *   - ticket:invalidated → entrada eliminada de cache local
 *   - ticket:added → entrada añadida a cache local
 *   - token:revoked → desactiva escáner y sale al menú
 *   - capacity:update → actualiza contadores en header
 *   - door:message → muestra notificación del manager
 *
 * Reconexión:
 *   - Phoenix Socket reconecta automáticamente con backoff exponencial
 *   - Al reconectar, solicita delta de cache (GET /api/scanner/cache/refresh)
 */
function connectScannerChannel(
  channelToken: string,
  eventId: string,
  handlers: ScannerChannelEvents,
): ScannerChannelHandle {
  const socket = new Socket(`${WS_URL}/scanner/websocket`, {
    params: { token: channelToken },
    reconnectAfterMs: (tries) => [1000, 2000, 5000, 10000][Math.min(tries - 1, 3)],
  });

  socket.connect();
  const channel = socket.channel(`scanner:${eventId}`, { token: channelToken });

  channel.join()
    .receive('ok', () => { /* Conectado */ })
    .receive('error', () => handlers.tokenRevoked?.({ scanner_token_id: 'unknown' }));

  // Registrar handlers tipados
  channel.on('ticket:invalidated', handlers.ticketInvalidated);
  channel.on('ticket:added', handlers.ticketAdded);
  channel.on('capacity:update', handlers.capacityUpdate);
  channel.on('door:message', handlers.doorMessage);
  channel.on('token:revoked', handlers.tokenRevoked);

  return { disconnect: () => { channel.leave(); socket.disconnect(); } };
}
```

### Notificaciones Push (mobile-user)

```typescript
/**
 * Registro y manejo de notificaciones push con expo-notifications.
 *
 * Precondiciones:
 *   - Permisos de notificación concedidos por el usuario
 *   - expo-notifications configurado en app.json
 *   - Usuario autenticado (para registrar token en backend)
 *
 * Postcondiciones:
 *   - Push token registrado en backend (mutation registerPushToken)
 *   - Notificaciones recibidas se muestran como banner del sistema
 *   - Tap en notificación navega a la pantalla correspondiente
 *
 * Tipos de notificación:
 *   - purchase_confirmed: navega a ticket/[id]
 *   - event_reminder: navega a event/[id]
 *   - event_updated: navega a event/[id]
 *   - ticket_transferred: navega a tickets tab
 */
async function registerForPushNotifications(): Promise<string | null> {
  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;

  if (existingStatus !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }

  if (finalStatus !== 'granted') return null;

  const tokenData = await Notifications.getExpoPushTokenAsync({
    projectId: Constants.expoConfig?.extra?.eas?.projectId,
  });

  // Registrar en backend
  await apolloClient.mutate({
    mutation: REGISTER_PUSH_TOKEN_MUTATION,
    variables: { token: tokenData.data, platform: Platform.OS },
  });

  return tokenData.data;
}

function useNotificationHandler() {
  useEffect(() => {
    const subscription = Notifications.addNotificationResponseReceivedListener(response => {
      const data = response.notification.request.content.data;
      switch (data.type) {
        case 'purchase_confirmed':
          router.push(`/ticket/${data.ticketId}`);
          break;
        case 'event_reminder':
        case 'event_updated':
          router.push(`/event/${data.eventId}`);
          break;
      }
    });
    return () => subscription.remove();
  }, []);
}
```

### OAuth2 — Google + Apple Sign-In

```typescript
/**
 * Flujo OAuth usando expo-auth-session.
 *
 * Precondiciones:
 *   - Google Client ID configurado en app.json (expo.extra.googleClientId)
 *   - Apple Sign-In habilitado en capabilities (iOS)
 *   - Backend soporta loginWithOAuth mutation
 *
 * Postcondiciones:
 *   - Si éxito: tokens JWT almacenados en SecureStore, usuario autenticado
 *   - Si cancelación: no-op, usuario permanece en login
 *   - Si error: muestra mensaje descriptivo
 *
 * Seguridad:
 *   - PKCE habilitado para Google OAuth
 *   - Apple devuelve identityToken firmado por Apple
 *   - Backend verifica tokens con las claves públicas del proveedor
 */
async function signInWithGoogle(): Promise<void> {
  const discovery = useAutoDiscovery('https://accounts.google.com');
  const [request, response, promptAsync] = useAuthRequest({
    clientId: GOOGLE_CLIENT_ID,
    scopes: ['openid', 'profile', 'email'],
    responseType: ResponseType.Code,
    usePKCE: true,
  }, discovery);

  const result = await promptAsync();
  if (result.type !== 'success') return;

  // Intercambiar code por id_token en backend
  await authStore.loginWithOAuth('google', result.params.id_token);
}

async function signInWithApple(): Promise<void> {
  const credential = await AppleAuthentication.signInAsync({
    requestedScopes: [
      AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
      AppleAuthentication.AppleAuthenticationScope.EMAIL,
    ],
  });

  if (!credential.identityToken) throw new Error('Apple Sign-In failed');
  await authStore.loginWithOAuth('apple', credential.identityToken);
}
```

## Ejemplo de Uso Completo

```typescript
// ─── mobile-user: Pantalla de ticket con QR dinámico ──────────────────────────
function TicketDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data } = useQuery(TICKET_QUERY, { variables: { id } });
  const ticket = data?.ticket;

  const { qrData, secondsLeft } = useRotatingQR(ticket);

  return (
    <View style={styles.container}>
      <QRCode value={qrData} size={280} />
      <ProgressRing seconds={secondsLeft} total={30} />
      <Text style={styles.tier}>{ticket.tierName}</Text>
      <Text style={styles.event}>{ticket.eventName}</Text>
      <Text style={styles.venue}>{ticket.venueName}</Text>
      <Text style={styles.date}>{formatDate(ticket.eventDate)}</Text>
    </View>
  );
}

// ─── mobile-manager: Pantalla de escaneo ──────────────────────────────────────
function ScanScreen() {
  const { lastResult, scan, clearLastResult, connectivity, scannedCount, pendingCount } = useScanner();
  const cameraRef = useRef<Camera>(null);

  const onCodeScanned = useCallback(async (codes: Code[]) => {
    if (lastResult.kind !== 'idle') return; // Evitar escaneos múltiples
    const qr = codes[0]?.value;
    if (!qr) return;

    const result = await scan(qr);

    // Feedback háptico según resultado
    if (result.kind === 'valid') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    else if (result.kind === 'already_used') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    else Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);

    // Auto-dismiss para válidos
    if (result.kind === 'valid') {
      setTimeout(() => clearLastResult(), 2000);
    }
  }, [lastResult.kind]);

  return (
    <View style={styles.fullscreen}>
      <ScannerHeader connectivity={connectivity} scanned={scannedCount} pending={pendingCount} />
      <Camera ref={cameraRef} codeScanner={{ codeTypes: ['qr'], onCodeScanned }} style={styles.camera} />
      {lastResult.kind !== 'idle' && <ScanResultOverlay result={lastResult} onDismiss={clearLastResult} />}
    </View>
  );
}
```

## Correctness Properties

*Una propiedad es una característica o comportamiento que debe cumplirse universalmente en todas las ejecuciones válidas del sistema — esencialmente, una declaración formal sobre lo que el sistema debe hacer. Las propiedades sirven como puente entre especificaciones legibles por humanos y garantías de corrección verificables por máquina.*

### Property 1: Idempotencia de escaneo

*Para cualquier* ticket válido y cualquier escáner activo, escanear el mismo ticket dos veces consecutivas debe retornar `valid` en el primer intento y `already_used` en el segundo. Un ticket nunca se valida dos veces independientemente de si la validación es online u offline.

**Validates: Requirements 8.6, 8.3**

### Property 2: Determinismo del hash de ticket

*Para cualquier* ticketId, eventId y pepper, la función `computeTicketHash(ticketId, eventId, pepper)` debe producir siempre el mismo hash SHA-256 de 64 caracteres hexadecimales. El hash es determinista y puro.

**Validates: Requirements 8.1**

### Property 3: Árbol de decisión offline

*Para cualquier* estado de caché y cualquier QR escaneado en modo offline: si el hash está en la caché y no en used_tickets, el resultado es `valid`; si el hash está en la caché y ya en used_tickets, el resultado es `already_used`; si el hash no está en la caché, el resultado es `not_in_cache`. No existe otro resultado posible en modo offline.

**Validates: Requirements 8.2, 8.3, 8.4**

### Property 4: Integridad criptográfica (round-trip)

*Para cualquier* plaintext JSON válido representando una DecryptedCache, cifrar con AES-256-GCM usando una clave derivada por HKDF y luego descifrar con la misma clave y token debe producir el plaintext original idéntico.

**Validates: Requirements 6.2**

### Property 5: Rechazo criptográfico con clave incorrecta

*Para cualquier* caché cifrada con AES-256-GCM, intentar descifrar con una clave derivada de un token diferente al original debe lanzar un error de autenticación GCM. Nunca debe retornar datos parciales o corruptos.

**Validates: Requirements 6.5**

### Property 6: Determinismo TOTP

*Para cualquier* ticket con secreto TOTP válido y cualquier timestamp fijo, llamar a `generateDynamicQR(ticket)` múltiples veces dentro de la misma ventana de 30 segundos debe producir exactamente el mismo payload QR.

**Validates: Requirements 5.4**

### Property 7: Rotación TOTP entre ventanas

*Para cualquier* ticket con secreto TOTP válido y cualesquiera dos timestamps t₁ y t₂ donde `⌊t₁/30000⌋ ≠ ⌊t₂/30000⌋`, los códigos TOTP generados deben ser diferentes. El QR cambia obligatoriamente en cada ventana de 30 segundos.

**Validates: Requirements 5.2, 5.5**

### Property 8: Estructura del payload QR

*Para cualquier* ticket activo con secreto TOTP válido, el payload generado por `generateDynamicQR` debe ser un JSON válido con exactamente los campos {ticketId, eventId, totp} donde totp es un string de exactamente 6 dígitos numéricos.

**Validates: Requirements 5.1**

### Property 9: Rechazo de evento incorrecto

*Para cualquier* QR cuyo eventId no coincide con el eventId del escáner activo, el Sistema_Escáner debe retornar `{kind: 'invalid', reason: 'wrong_event'}` sin realizar ninguna petición de red.

**Validates: Requirements 7.5**

### Property 10: Consistencia de caché ante eventos del canal

*Para cualquier* estado de caché y cualquier evento `ticket:invalidated(hash)` recibido por el Phoenix Channel, la entrada con ese hash debe ser eliminada de la DecryptedCache. Análogamente, para cualquier evento `ticket:added(entry)`, la nueva entrada debe estar presente en la caché. Escaneos posteriores deben reflejar el estado actualizado.

**Validates: Requirements 10.1, 10.2**

### Property 11: Validación del esquema de registro

*Para cualquier* string de email, contraseña y confirmación: el esquema de validación de registro debe aceptar solo combinaciones donde el email tiene formato válido, la contraseña tiene ≥8 caracteres con al menos una mayúscula y un número, y la confirmación coincide exactamente con la contraseña. Cualquier input que no cumpla todas las condiciones debe ser rechazado.

**Validates: Requirements 3.2**

### Property 12: Terminación del polling de orden

*Para cualquier* secuencia de respuestas del servidor al consultar el estado de una orden, el polling debe terminar cuando el estado es COMPLETED o FAILED, o tras 30 intentos (60 segundos). El polling nunca continúa indefinidamente.

**Validates: Requirements 4.3**

### Property 13: Completitud de traducciones

*Para cualquier* clave de traducción presente en el archivo de español (es.json), debe existir una clave correspondiente en el archivo de inglés (en.json). Ambos archivos deben tener exactamente el mismo conjunto de claves.

**Validates: Requirements 12.3**

### Property 14: Fallback de idioma

*Para cualquier* clave de traducción que no existe en el idioma seleccionado (inglés), el Sistema_i18n debe retornar la traducción en español como fallback. Nunca debe mostrar una clave sin traducir al usuario.

**Validates: Requirements 12.4**

### Property 15: Enrutamiento de notificaciones push

*Para cualquier* notificación recibida con un campo `type` válido, el Sistema_Push debe navegar a la pantalla correcta: `purchase_confirmed` → `/ticket/{ticketId}`, `event_reminder` o `event_updated` → `/event/{eventId}`. El enrutamiento es determinista basado en el tipo.

**Validates: Requirements 11.2, 11.3**

### Property 16: Limpieza completa al desactivar escáner

*Para cualquier* estado del escáner (activo con caché, tickets usados y escaneos pendientes), al ejecutar la desactivación, la DecryptedCache en memoria debe ser null, SecureStore no debe contener datos del escáner, y las tablas SQLite (used_tickets, pending_scans) deben estar vacías.

**Validates: Requirements 14.5**

## Error Handling

### Escenario 1: Token de acceso expirado durante operación

**Condición**: GraphQL retorna error con `extensions.code === 'UNAUTHENTICATED'`
**Respuesta**: refreshLink intercepta, ejecuta `refreshToken` mutation via fetch directo
**Recuperación**: Si refresh exitoso → retry automático transparente. Si falla → limpia SecureStore, navega a login.

### Escenario 2: Pérdida de conectividad durante escaneo

**Condición**: `fetch` lanza `TypeError: Network request failed` o servidor retorna 5xx
**Respuesta**: `setConnectivity('degraded')`, fallback a validación offline con cache local
**Recuperación**: Al restaurar conectividad → `syncPending()` automático, `refreshCacheNow()` para obtener delta

### Escenario 3: Token escáner revocado mid-evento

**Condición**: Phoenix Channel recibe `token:revoked` o REST retorna 401
**Respuesta**: `deactivate()` — limpia cache, cierra channel, borra SQLite
**Recuperación**: Staff debe obtener nuevo token del manager e introducirlo manualmente

### Escenario 4: Pago fallido o cancelado

**Condición**: Stripe Payment Sheet retorna error o usuario cancela
**Respuesta**: Si cancelado → vuelve a selección de entradas. Si error → muestra mensaje + botón reintentar.
**Recuperación**: La reserva de stock expira en 15 minutos automáticamente. El usuario puede reintentar.

### Escenario 5: Cache corrupta o master key cambiada

**Condición**: `decryptCache` lanza error de autenticación GCM
**Respuesta**: `clearActivation()` — elimina cache y meta de SecureStore
**Recuperación**: Staff debe reactivar el escáner (introduce token de nuevo → descarga cache fresca)

### Escenario 6: QR de evento incorrecto

**Condición**: `parsed.eventId !== meta.eventId`
**Respuesta**: Retorna `{ kind: 'invalid', reason: 'wrong_event' }` con feedback háptico de error
**Recuperación**: Automática — el escáner vuelve a estado IDLE para el siguiente escaneo

## Testing Strategy

### Tests Unitarios

- **Stores (Zustand)**: Verificar transiciones de estado, hydrate/persist, y edge cases
- **Crypto**: `computeTicketHash`, `decryptCache`, `generateDynamicQR` con vectores conocidos
- **Apollo links**: Mock de SecureStore + fetch para verificar refresh flow
- **Validación (zod)**: Schemas de formularios con inputs válidos e inválidos
- **Utilidades**: formateo de fechas, i18n helpers, parseo de QR

### Tests de Integración

- **Flujo auth completo**: register → login → refresh → logout con Apollo MockedProvider
- **Flujo compra**: selección → mutation → Payment Sheet mock → polling → confirmación
- **Flujo escáner**: activate → scan online → scan offline → sync
- **Phoenix Channel**: mock de Socket/Channel para verificar handlers de eventos

### Property-Based Testing

**Librería**: fast-check

- **TOTP determinismo**: ∀ secret, ∀ timestamp en misma ventana → mismo código
- **Hash consistencia**: ∀ ticketId, eventId, pepper → hash es determinista y de 64 chars hex
- **Descifrado round-trip**: ∀ plaintext → encrypt(plaintext) → decrypt(ciphertext) === plaintext
- **Idempotencia scan offline**: ∀ hash válido → scan + scan → valid + already_used

### Tests E2E (Detox o Maestro)

- Flujo completo de compra de entrada (con Stripe test mode)
- Flujo completo de escaneo (activación → scan → resultado)
- OAuth login (Google + Apple simulados)
- Navegación entre tabs y deep links
- Comportamiento offline (modo avión simulado)

## Consideraciones de Rendimiento

| Métrica | Objetivo | Estrategia |
|---------|----------|------------|
| Compra de entrada | < 300ms p99 | Mutation optimista + polling ligero |
| Verificación online | < 100ms | REST directo (no GraphQL), payload mínimo |
| Verificación offline | < 50ms | Hash lookup en array en memoria (no SQLite para búsqueda) |
| Cámara → QR detectado | < 200ms | react-native-vision-camera con frame processor nativo |
| QR → resultado (online) | < 500ms | Incluye red + verificación servidor |
| QR → resultado (offline) | < 50ms | SHA-256 + array.find + SQLite insert |
| Arranque de app | < 2s | Lazy loading de pantallas, preload de tokens |
| Rotación QR | Exacta cada 30s | setInterval(1000) + recálculo en frontera de ventana |

### Optimizaciones Específicas

- **Cache en memoria**: La `DecryptedCache` se mantiene en el store Zustand (RAM), no se descifra en cada scan
- **Relay-style pagination**: Cursor pagination para listas infinitas (eventos, tickets)
- **Image caching**: `expo-image` con cache automático para avatares y logos
- **Bundle splitting**: Expo Router hace code-splitting automático por ruta
- **Hermes engine**: Habilitado por defecto en Expo SDK 55 para arranque rápido
- **Reanimated**: Animaciones en el hilo UI nativo (no JS thread)

## Consideraciones de Seguridad

### Almacenamiento de Credenciales

- **Access token**: `expo-secure-store` (Keychain iOS / EncryptedSharedPreferences Android)
- **Refresh token**: `expo-secure-store` (mismo mecanismo)
- **Scanner cache**: `expo-secure-store` (blob cifrado AES-256-GCM)
- **Master key escáner**: Generada una vez con `expo-crypto.getRandomBytes(32)`, persistida en SecureStore
- **Nunca en**: AsyncStorage, MMKV sin cifrado, logs, estado de React

### Protección del QR Dinámico

- TOTP con secreto único por ticket (Base32, 160 bits)
- Rotación cada 30 segundos — screenshots caducan en < 60s
- Servidor acepta ±1 ventana para compensar drift de reloj
- El secreto TOTP nunca se transmite después de la compra (solo en el ticket object inicial)

### Seguridad del Escáner

- Token escáner ≠ JWT de usuario — no da acceso a datos personales
- Cache cifrada con AES-256-GCM + HKDF derivation — ilegible sin master key + token
- Pepper del servidor dentro del blob cifrado — no se puede computar hashes sin descifrar
- SQLite local no contiene datos sensibles (solo hashes + timestamps)
- Biometric/PIN requerido para cambiar entre modo Manager y modo Scanner

### Comunicación

- Todas las conexiones sobre HTTPS/WSS
- Certificate pinning opcional para producción (expo-secure-store + custom fetch)
- GraphQL: sin introspección en producción, depth limit 10, complexity limit 200
- Scanner REST: autenticación por `X-Scanner-Token` header (no Bearer JWT)

## Esquemas de Validación (Zod)

```typescript
// ─── Formulario de Login ──────────────────────────────────────────────────────
const loginSchema = z.object({
  email: z.string().email('Email inválido'),
  password: z.string().min(8, 'Mínimo 8 caracteres'),
});

// ─── Formulario de Registro ───────────────────────────────────────────────────
const registerSchema = z.object({
  email: z.string().email('Email inválido'),
  password: z.string().min(8).regex(/[A-Z]/, 'Debe contener mayúscula').regex(/[0-9]/, 'Debe contener número'),
  confirmPassword: z.string(),
  firstName: z.string().min(1, 'Nombre requerido').max(50),
  lastName: z.string().min(1, 'Apellido requerido').max(50),
  acceptTerms: z.literal(true, { errorMap: () => ({ message: 'Debes aceptar los términos' }) }),
}).refine(d => d.password === d.confirmPassword, {
  message: 'Las contraseñas no coinciden',
  path: ['confirmPassword'],
});

// ─── Selección de Entradas ────────────────────────────────────────────────────
const purchaseItemSchema = z.object({
  ticketTypeId: z.string().uuid(),
  quantity: z.number().int().min(1).max(10),
});

const purchaseSchema = z.object({
  eventId: z.string().uuid(),
  items: z.array(purchaseItemSchema).min(1, 'Selecciona al menos una entrada'),
});

// ─── Token Escáner ────────────────────────────────────────────────────────────
const scannerTokenSchema = z.object({
  token: z.string().min(1, 'Token requerido').max(8, 'Máximo 8 caracteres').regex(/^[A-Za-z0-9-]+$/, 'Solo letras, números y guiones'),
});

// ─── Crear Evento (Manager) ───────────────────────────────────────────────────
const createEventSchema = z.object({
  title: z.string().min(3, 'Mínimo 3 caracteres').max(200),
  description: z.string().min(10, 'Mínimo 10 caracteres').max(5000),
  venueId: z.string().uuid('Selecciona un recinto'),
  startsAt: z.string().datetime(),
  endsAt: z.string().datetime(),
  visibility: z.enum(['DRAFT', 'PUBLISHED', 'ARCHIVED']),
  capacity: z.number().int().min(1).max(100000).optional(),
}).refine(d => new Date(d.endsAt) > new Date(d.startsAt), {
  message: 'La fecha de fin debe ser posterior al inicio',
  path: ['endsAt'],
});
```

## Animaciones y Feedback Háptico

### Patrones de Animación (react-native-reanimated)

| Contexto | Animación | Duración |
|----------|-----------|----------|
| Resultado escáner VALID | Fade in + scale bounce (verde) | 300ms ease-out |
| Resultado escáner INVALID | Shake horizontal + fade in (rojo) | 400ms spring |
| Resultado escáner ALREADY_USED | Fade in (naranja) | 200ms linear |
| Rotación QR | Fade out viejo → fade in nuevo | 500ms crossfade |
| Progress ring QR | Animación circular continua | 30s linear |
| Transición entre tabs | Shared element transition | 250ms ease |
| Pull-to-refresh | Spring bounce | 300ms spring |
| Skeleton loading | Shimmer gradient | Loop 1.5s |
| Toast/snackbar | Slide from top + fade | 200ms ease-out |

### Patrones de Feedback Háptico (expo-haptics)

| Evento | Tipo | Intensidad |
|--------|------|------------|
| Scan VALID | `notificationAsync(Success)` | Fuerte |
| Scan ALREADY_USED | `notificationAsync(Warning)` | Media |
| Scan INVALID | `notificationAsync(Error)` | Fuerte |
| Botón primario tap | `impactAsync(Light)` | Ligera |
| Pull-to-refresh trigger | `impactAsync(Medium)` | Media |
| Compra completada | `notificationAsync(Success)` | Fuerte |
| Error de formulario | `notificationAsync(Error)` | Ligera |
| Tab switch | `selectionAsync()` | Mínima |

## Internacionalización (i18n)

### Configuración

```typescript
// lib/i18n/index.ts — compartido ambas apps
import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import { getLocales } from 'expo-localization';
import es from './es.json';
import en from './en.json';

const deviceLocale = getLocales()[0]?.languageCode ?? 'es';

i18n.use(initReactI18next).init({
  resources: { es: { translation: es }, en: { translation: en } },
  lng: deviceLocale === 'en' ? 'en' : 'es', // Default español
  fallbackLng: 'es',
  interpolation: { escapeValue: false },
});
```

### Estructura de Traducciones

```json
{
  "common": {
    "loading": "Cargando...",
    "error": "Ha ocurrido un error",
    "retry": "Reintentar",
    "cancel": "Cancelar",
    "save": "Guardar",
    "confirm": "Confirmar"
  },
  "auth": {
    "login": "Iniciar sesión",
    "register": "Crear cuenta",
    "logout": "Cerrar sesión",
    "forgotPassword": "¿Olvidaste tu contraseña?"
  },
  "scanner": {
    "activate": "Activar escáner",
    "enterToken": "Introduce el token del escáner",
    "ready": "Listo para escanear",
    "valid": "Entrada válida",
    "alreadyUsed": "Ya utilizada",
    "invalid": "Entrada no válida",
    "offlineValid": "Válida (offline)",
    "notInCache": "No encontrada",
    "syncPending": "{{count}} escaneos pendientes de sincronizar"
  },
  "tickets": {
    "myTickets": "Mis entradas",
    "purchase": "Comprar entradas",
    "selectQuantity": "Selecciona cantidad",
    "total": "Total",
    "confirmPurchase": "Confirmar compra",
    "purchaseSuccess": "¡Compra realizada!",
    "qrRotating": "El código se actualiza cada 30 segundos"
  }
}
```

## Estrategia de Código Compartido

### Paquetes Existentes Reutilizados

| Paquete | Usado por | Propósito |
|---------|-----------|-----------|
| `@zeny/api-client` | Ambas apps | Apollo Client, operaciones GraphQL tipadas, CodeGen |
| `@zeny/types` | Ambas apps | Enums (Role, EventVisibility), interfaces de dominio |
| `@zeny/totp` | mobile-manager | TOTP generation, hash computation, cache management |

### Código Compartido Nuevo (dentro de cada app)

No se crea un paquete `@zeny/mobile-shared` para evitar complejidad innecesaria. En su lugar:

- **Patrones duplicados aceptables**: Auth store, Apollo config, i18n setup (< 100 líneas cada uno, con diferencias sutiles entre apps)
- **Componentes UI**: Cada app tiene sus propios componentes RN (no se reutiliza `@zeny/ui` que es web-only)
- **Hooks compartibles**: Si un hook es idéntico en ambas apps, se extrae a `@zeny/api-client` como utility

### Dependencias Clave por App

**mobile-user** (exclusivas):
- `@stripe/stripe-react-native` — Payment Sheet
- `expo-notifications` — Push notifications
- `expo-auth-session` — OAuth Google
- `expo-image-picker` — Avatar upload

**mobile-manager** (exclusivas):
- `react-native-vision-camera` — QR scanner
- `expo-sqlite` — Offline scan log
- `expo-crypto` — Random bytes para UUIDs
- `expo-haptics` — Feedback táctil escáner
- `@noble/ciphers` + `@noble/hashes` — AES-256-GCM + SHA-256
- `phoenix` — WebSocket channels
- `@react-native-community/netinfo` — Detección de conectividad

## Dependencias

### mobile-user

| Dependencia | Versión | Propósito |
|-------------|---------|-----------|
| expo | ~55.0.x | Framework base |
| expo-router | ~55.0.x | File-based routing |
| react-native | 0.83.x | Runtime |
| @apollo/client | ^4.x | GraphQL client |
| @stripe/stripe-react-native | ^0.63.x | Payment Sheet |
| expo-secure-store | ~55.0.x | Token storage |
| expo-notifications | ~55.0.x | Push notifications |
| expo-auth-session | ~55.0.x | OAuth flows |
| expo-image | ~55.0.x | Image caching |
| expo-haptics | ~55.0.x | Haptic feedback |
| zustand | ^5.x | State management |
| react-hook-form | ^7.x | Form management |
| zod | ^4.x | Validation |
| i18next + react-i18next | ^25.x / ^15.x | i18n |
| react-native-reanimated | ^3.x | Animations |
| react-native-qrcode-svg | ^6.x | QR code rendering |

### mobile-manager

| Dependencia | Versión | Propósito |
|-------------|---------|-----------|
| expo | ~55.0.x | Framework base |
| expo-router | ~55.0.x | File-based routing |
| react-native | 0.83.x | Runtime |
| @apollo/client | ^4.x | GraphQL client |
| react-native-vision-camera | ^4.x | QR camera scanner |
| expo-sqlite | ~55.0.x | Offline scan database |
| expo-secure-store | ~55.0.x | Encrypted cache storage |
| expo-crypto | ~55.0.x | Crypto random |
| expo-haptics | ~55.0.x | Haptic feedback |
| @noble/ciphers | ^2.x | AES-256-GCM |
| @noble/hashes | ^2.x | SHA-256, HKDF |
| phoenix | ^1.7.x | WebSocket channels |
| @react-native-community/netinfo | ^11.x | Connectivity detection |
| zustand | ^5.x | State management |
| react-hook-form | ^7.x | Form management |
| zod | ^4.x | Validation |
| i18next + react-i18next | ^25.x / ^15.x | i18n |
| react-native-reanimated | ^3.x | Animations |

## Estrategia Offline Completa

### Diagrama de Estados de Conectividad

```mermaid
stateDiagram-v2
    [*] --> Online
    Online --> Degraded: fetch timeout / 5xx
    Online --> Offline: NetInfo disconnected
    Degraded --> Online: fetch success
    Degraded --> Offline: NetInfo disconnected
    Offline --> Online: NetInfo connected + fetch success
    Offline --> Degraded: NetInfo connected + fetch fails
```

### Comportamiento por Estado

| Estado | Validación | Sync | Cache Refresh | UI Indicator |
|--------|-----------|------|---------------|--------------|
| Online | REST API | Automático | Via Channel | 🟢 |
| Degraded | Offline fallback | Retry con backoff | Manual | 🟡 |
| Offline | Cache local | Encolado | No disponible | 🔴 |

### Ciclo de Vida del Cache

1. **Activación**: Descarga completa cifrada → SecureStore
2. **Uso**: Descifra en memoria al hydrate → Zustand store
3. **Actualización live**: Phoenix Channel patches (add/remove entries)
4. **Reconexión**: `GET /api/scanner/cache/refresh` → delta patch
5. **Expiración**: `validUntil` alcanzado → escáner se desactiva
6. **Desactivación**: Limpia SecureStore + SQLite + memoria

### Sync Queue — Retry Strategy

```typescript
const SYNC_RETRY_INTERVALS = [1000, 2000, 5000, 10000, 30000]; // ms

async function syncWithRetry(): Promise<void> {
  for (let attempt = 0; attempt < SYNC_RETRY_INTERVALS.length; attempt++) {
    try {
      await syncPending();
      return; // Éxito
    } catch {
      await sleep(SYNC_RETRY_INTERVALS[attempt]);
    }
  }
  // Después de 5 intentos, espera a que NetInfo reporte online
}
```

## Accesibilidad

### Requisitos WCAG AA

- **Contraste**: Todos los textos cumplen ratio 4.5:1 (normal) o 3:1 (grande)
- **Touch targets**: Mínimo 44x44 puntos para todos los elementos interactivos
- **Screen reader**: Todos los elementos tienen `accessibilityLabel` descriptivo
- **Roles**: `accessibilityRole` correcto (button, link, header, image)
- **Estados**: `accessibilityState` para disabled, selected, checked
- **Anuncios**: Resultados del escáner se anuncian via `AccessibilityInfo.announceForAccessibility()`
- **Reducir movimiento**: Respeta `useReducedMotion()` — desactiva animaciones
- **Tamaño de texto**: Soporta Dynamic Type (iOS) y font scaling (Android)

### Escáner — Accesibilidad Específica

- Resultado VALID/INVALID anunciado por VoiceOver/TalkBack automáticamente
- Feedback sonoro opcional (además del háptico) para usuarios con discapacidad visual
- Alto contraste en pantallas de resultado (verde/rojo/naranja sobre fondo sólido)
- Timer del QR anunciado cada 10 segundos ("Quedan X segundos")

## Consideraciones para el TFG

### Aspectos Demostrativos Clave

1. **Seguridad criptográfica**: AES-256-GCM + HKDF + TOTP — demostrable con diagramas de flujo
2. **Arquitectura offline-first**: Cache cifrada + SQLite + sync queue — demostrable cortando WiFi
3. **Tiempo real**: Phoenix Channels para revocación < 1s — demostrable en vivo
4. **Pagos**: Stripe Payment Sheet integrado — demostrable con test mode
5. **Cross-platform**: Una base de código TypeScript para iOS + Android
6. **Rendimiento**: Métricas medibles (< 50ms offline, < 500ms online)
7. **i18n**: Cambio de idioma en vivo ES ↔ EN
8. **OAuth**: Login con Google/Apple en un tap

### Métricas para la Presentación

- Líneas de código compartido vs específico por plataforma
- Tiempo de respuesta p50/p95/p99 para operaciones críticas
- Cobertura de tests (objetivo: > 80% líneas)
- Número de pantallas implementadas por app
- Tamaño del bundle (APK/IPA)
