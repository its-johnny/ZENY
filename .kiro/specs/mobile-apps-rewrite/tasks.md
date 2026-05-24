# Implementation Plan: Mobile Apps Rewrite

> [!NOTE]
> **UNIFIED BRANDING & DESIGN SYSTEM UPDATE**
> This implementation task list has been updated to follow the **Liquid Glass Neon** visual identity guidelines and integrate the new shared React Native design library **`@zeny/mobile-ui`**, in accordance with [unified-web-platform-redesign/tasks.md](file:///c:/Users/sellm/Documents/ZENY/.kiro/specs/unified-web-platform-redesign/tasks.md).
> Custom UI layout primitives and mobile design elements must be sourced directly from the `@zeny/mobile-ui` package dependencies.

## Overview

Reescritura completa de las aplicaciones móviles **mobile-user** (ZENY) y **mobile-manager** (ZENY Manager) sobre Expo SDK 55, React Native 0.83 y Expo Router v4, adoptando la nueva línea de diseño premium **Liquid Glass Neon** mediante la librería **`@zeny/mobile-ui`**. El plan se organiza en fases incrementales: scaffolding → infraestructura compartida → autenticación → flujos específicos por app → cross-cutting concerns → testing. Cada tarea construye sobre las anteriores y termina con integración funcional.


## Tasks

- [x] 1. Scaffolding y estructura de proyecto
  - [x] 1.1 Configurar estructura de navegación Expo Router v4 en mobile-user
    - Crear estructura de carpetas `app/` según diseño: `(tabs)/`, `auth/`, `onboarding/`, `event/[id]/`, `purchase/[orderId]/`, `ticket/[id]/`, `marketplace/`, `artist/[id]/`
    - Implementar `_layout.tsx` raíz con providers placeholder (Apollo, Stripe, Auth, i18n)
    - Implementar `(tabs)/_layout.tsx` con 4 tabs: Inicio, Buscar, Entradas, Perfil
    - Crear pantallas placeholder con texto identificativo para cada ruta
    - _Requisitos: 18.1, 18.4_

  - [x] 1.2 Configurar estructura de navegación Expo Router v4 en mobile-manager
    - Crear estructura de carpetas `app/` según diseño: `(tabs)/`, `auth/`, `event/`, `(scanner)/`, `(manager)/`
    - Implementar `_layout.tsx` raíz con providers placeholder (Apollo, Auth, i18n)
    - Implementar `(tabs)/_layout.tsx` con 4 tabs: Eventos, Empresa, Escáner, Perfil
    - Crear `(scanner)/_layout.tsx` fullscreen sin tabs
    - Crear pantallas placeholder para cada ruta
    - _Requisitos: 18.2, 18.3_

  - [x] 1.3 Instalar y configurar dependencias faltantes en ambas apps
    - mobile-user: añadir `react-native-reanimated`, `react-native-qrcode-svg`, `expo-haptics` al package.json
    - mobile-manager: añadir `react-native-reanimated` al package.json
    - Verificar que `fast-check` está disponible como devDependency en ambas apps para property tests
    - Configurar `babel.config.js` con plugin de Reanimated en ambas apps
    - Ejecutar `pnpm install` y verificar resolución de dependencias
    - _Requisitos: 13.5, 16.3_

  - [x] 1.4 Configurar esquemas de validación Zod compartidos
    - Crear `lib/validation/schemas.ts` en cada app con los schemas: `loginSchema`, `registerSchema`, `purchaseSchema`, `scannerTokenSchema`, `createEventSchema`
    - Implementar refinements para contraseñas (≥8 chars, mayúscula, número, coincidencia)
    - _Requisitos: 3.2, 4.1_

- [x] 2. Infraestructura compartida — Apollo Client y Auth Store
  - [x] 2.1 Implementar Apollo Client con auth link y refresh link en mobile-user
    - Crear `lib/apollo/client.ts` con `createApolloClient()` según diseño
    - Implementar `authLink` que lee access token de SecureStore y lo inyecta como Bearer header
    - Implementar `refreshLink` con `onError` que intercepta UNAUTHENTICATED, ejecuta refresh y reintenta
    - Configurar `InMemoryCache` con `typePolicies` para relay-style pagination (events, myTickets)
    - Crear `ApolloProvider` wrapper en `lib/apollo/provider.tsx`
    - _Requisitos: 1.3, 1.4_

  - [x] 2.2 Implementar Apollo Client con auth link y refresh link en mobile-manager
    - Crear `lib/apollo/client.ts` con configuración análoga a mobile-user
    - Configurar `typePolicies` para `myCompanyEvents` con relay pagination
    - Crear `ApolloProvider` wrapper en `lib/apollo/provider.tsx`
    - _Requisitos: 1.3, 1.4_

  - [x] 2.3 Implementar Auth Store (Zustand) compartido
    - Crear `lib/stores/auth.ts` en ambas apps con la interfaz `AuthStore` del diseño
    - Implementar `hydrate()`: lee tokens de SecureStore, verifica con `currentUser` query
    - Implementar `login()`: mutation `login`, almacena tokens en SecureStore
    - Implementar `loginWithOAuth()`: mutation `loginWithOAuth` con provider + idToken
    - Implementar `register()`: mutation `register` (solo mobile-user)
    - Implementar `logout()`: limpia SecureStore, resetea Apollo cache
    - Implementar `refreshTokens()`: mutation `refreshToken`, actualiza SecureStore
    - _Requisitos: 1.1, 1.2, 1.3, 1.4, 1.5, 2.3, 14.1_

  - [x] 2.4 Escribir property test para validación de registro (Property 11)
    - **Property 11: Validación del esquema de registro**
    - Generar combinaciones arbitrarias de email, password, confirmPassword con fast-check
    - Verificar que solo se aceptan inputs donde: email válido, password ≥8 con mayúscula+número, confirmación coincide
    - **Valida: Requisitos 3.2**

  - [x]* 2.5 Escribir tests unitarios para Auth Store
    - Test hydrate con tokens válidos/expirados/ausentes
    - Test login exitoso y fallido
    - Test refresh silencioso y fallback a logout
    - Mock de SecureStore y Apollo mutations
    - _Requisitos: 1.1, 1.3, 1.4, 1.5_

- [x] 3. Internacionalización (i18n)

  - [x] 3.1 Configurar i18next en ambas apps
    - Crear `lib/i18n/index.ts` con configuración según diseño (i18next + react-i18next + expo-localization)
    - Crear archivos `lib/i18n/es.json` y `lib/i18n/en.json` con estructura completa de traducciones
    - Implementar detección de idioma del dispositivo con fallback a español
    - Integrar provider en `_layout.tsx` raíz de ambas apps
    - _Requisitos: 12.1, 12.4_

  - [x] 3.2 Implementar UI Store con preferencias de idioma y tema
    - Crear `lib/stores/ui.ts` en ambas apps con interfaz `UIStore` del diseño
    - Implementar persistencia de preferencias (locale, theme, haptic, sound) en AsyncStorage
    - Implementar `setLocale()` que cambia `i18n.changeLanguage()` sin reiniciar la app
    - _Requisitos: 12.2, 13.1_

  - [x]* 3.3 Escribir property test para completitud de traducciones (Property 13)
    - **Property 13: Completitud de traducciones**
    - Verificar que para toda clave en es.json existe la misma clave en en.json y viceversa
    - **Valida: Requisitos 12.3**

  - [x]* 3.4 Escribir property test para fallback de idioma (Property 14)
    - **Property 14: Fallback de idioma**
    - Para cualquier clave ausente en inglés, verificar que i18next retorna la traducción española
    - **Valida: Requisitos 12.4**

- [x] 4. Checkpoint — Verificar scaffolding e infraestructura base
  - Asegurar que todas las pruebas pasan, preguntar al usuario si surgen dudas.

- [x] 5. Flujo de autenticación — Pantallas y OAuth

  - [x] 5.1 Implementar pantallas de login en ambas apps
    - Crear `app/auth/login.tsx` con formulario email/password usando react-hook-form + zod resolver
    - Integrar botones "Continuar con Google" y "Continuar con Apple"
    - Implementar manejo de errores con mensajes descriptivos sin revelar existencia de email
    - Conectar con Auth Store `login()` y navegar a tabs tras éxito
    - Añadir accessibilityLabel a todos los elementos interactivos
    - _Requisitos: 1.1, 1.2, 2.1, 2.2, 17.1_

  - [x] 5.2 Implementar pantalla de registro en mobile-user
    - Crear `app/auth/register.tsx` con formulario completo (email, password, confirm, nombre, apellido, términos)
    - Validar con `registerSchema` de Zod (≥8 chars, mayúscula, número, coincidencia)
    - Implementar checkbox de aceptación de términos obligatorio
    - Conectar con Auth Store `register()` y navegar a tabs tras éxito
    - _Requisitos: 3.1, 3.2, 3.3, 3.4_

  - [x] 5.3 Implementar OAuth Google con expo-auth-session
    - Crear `lib/auth/google.ts` con flujo PKCE usando `useAuthRequest`
    - Configurar Google Client ID desde `app.json` extra
    - Intercambiar code por id_token y llamar `authStore.loginWithOAuth('google', idToken)`
    - Manejar cancelación (no-op) y errores (mensaje descriptivo)
    - _Requisitos: 2.1, 2.4, 2.5_

  - [x] 5.4 Implementar Apple Sign-In con expo-apple-authentication
    - Crear `lib/auth/apple.ts` con `AppleAuthentication.signInAsync`
    - Obtener identityToken y llamar `authStore.loginWithOAuth('apple', identityToken)`
    - Manejar cancelación y errores
    - Condicionar botón Apple a `AppleAuthentication.isAvailableAsync()` (solo iOS)
    - _Requisitos: 2.2, 2.4, 2.5_

  - [x] 5.5 Implementar guard de autenticación y navegación condicional
    - Crear `lib/auth/guard.tsx` que redirige a `auth/login` si no autenticado
    - Integrar en `_layout.tsx` raíz: si `!isAuthenticated && isHydrated` → redirect a auth
    - Implementar splash screen durante hydrate del Auth Store
    - _Requisitos: 18.4_

  - [x]* 5.6 Escribir tests unitarios para flujo de autenticación
    - Test login exitoso/fallido con Apollo MockedProvider
    - Test refresh silencioso con retry de operación original
    - Test OAuth cancelación y error
    - Test guard de navegación con diferentes estados de auth
    - _Requisitos: 1.1, 1.2, 1.3, 2.1, 2.2_

- [x] 6. mobile-user — Exploración de eventos y navegación principal

  - [x] 6.1 Implementar pantalla Home con eventos destacados
    - Crear `app/(tabs)/index.tsx` con query de eventos destacados y próximos
    - Implementar lista con relay-style pagination (cursor-based infinite scroll)
    - Crear componente `EventCard` con imagen, título, fecha, venue, precio desde
    - Implementar pull-to-refresh con animación spring
    - Skeleton loading con shimmer durante carga
    - _Requisitos: 18.1, 16.3_

  - [x] 6.2 Implementar pantalla de búsqueda de eventos
    - Crear `app/(tabs)/search.tsx` con input de búsqueda
    - Integrar búsqueda contra GraphQL (query `events` con filtro `search`)
    - Implementar debounce de 300ms en el input
    - Mostrar resultados con `EventCard` reutilizable
    - _Requisitos: 18.1_

  - [x] 6.3 Implementar pantalla de detalle de evento
    - Crear `app/event/[id]/index.tsx` con query completa del evento
    - Mostrar: imagen hero, título, descripción, fecha/hora, venue, artistas, tipos de entrada disponibles
    - Botón "Comprar entradas" que navega a `event/[id]/purchase`
    - _Requisitos: 4.1, 18.1_

  - [x] 6.4 Implementar pantalla de perfil y ajustes
    - Crear `app/(tabs)/profile.tsx` con datos del usuario actual
    - Implementar selector de idioma (ES/EN) conectado a UI Store
    - Implementar toggle de tema (light/dark/system)
    - Implementar toggle de feedback háptico
    - Botón de cerrar sesión conectado a Auth Store `logout()`
    - _Requisitos: 12.2, 13.1_

- [x] 7. mobile-user — Compra de entradas con Stripe

  - [x] 7.1 Implementar Purchase Store (Zustand)
    - Crear `lib/stores/purchase.ts` con interfaz `PurchaseStore` del diseño
    - Implementar `setQuantity()`, `initiatePurchase()`, `confirmPayment()`, `pollStatus()`, `reset()`
    - Implementar `pollOrderStatus()` con máximo 30 intentos × 2s = 60s timeout
    - _Requisitos: 4.1, 4.3, 4.7_

  - [x] 7.2 Implementar pantalla de selección de entradas y pago
    - Crear `app/event/[id]/purchase.tsx` con lista de tipos de entrada y selectores de cantidad
    - Validar selección con `purchaseSchema` de Zod (mínimo 1 item)
    - Mostrar total calculado en tiempo real
    - Botón "Confirmar compra" que ejecuta `initiatePurchase()` → `presentPaymentSheet()`
    - Configurar Stripe Provider en `_layout.tsx` raíz con `publishableKey`
    - _Requisitos: 4.1, 4.2, 4.5_

  - [x] 7.3 Implementar pantalla de confirmación de compra
    - Crear `app/purchase/[orderId]/confirmation.tsx`
    - Mostrar estado de polling con indicador de progreso
    - Al recibir COMPLETED: mostrar entradas generadas con animación de éxito
    - Al recibir FAILED: mostrar error con botón de reintentar
    - Al timeout: informar y sugerir verificar en "Mis Entradas"
    - _Requisitos: 4.3, 4.4, 4.6, 4.7_

  - [x]* 7.4 Escribir property test para terminación del polling (Property 12)
    - **Property 12: Terminación del polling de orden**
    - Generar secuencias arbitrarias de respuestas (PENDING, PROCESSING, COMPLETED, FAILED)
    - Verificar que polling termina en COMPLETED/FAILED o tras 30 intentos, nunca continúa indefinidamente
    - **Valida: Requisitos 4.3**

  - [x]* 7.5 Escribir tests unitarios para flujo de compra
    - Test Purchase Store: selección → mutation → polling → confirmación
    - Test timeout de polling (30 intentos)
    - Test cancelación de Payment Sheet
    - Test error de pago con retry
    - _Requisitos: 4.1, 4.3, 4.5, 4.6_

- [x] 8. mobile-user — QR dinámico con TOTP

  - [x] 8.1 Implementar Tickets Store y pantalla de mis entradas
    - Crear `lib/stores/tickets.ts` con interfaz `TicketsStore` del diseño
    - Crear `app/(tabs)/tickets.tsx` con lista de entradas del usuario (relay pagination)
    - Mostrar estado visual por ticket (ACTIVE verde, USED gris, CANCELLED rojo)
    - Implementar `refreshAfterPurchase()` para actualizar tras compra exitosa
    - _Requisitos: 5.1, 18.1_

  - [x] 8.2 Implementar generación de QR dinámico con TOTP
    - Crear `lib/qr/generate.ts` con `generateDynamicQR(ticket)` según diseño (RFC 6238, ventanas 30s)
    - Reutilizar `generateTOTP` y `base32Decode` de `@zeny/totp` si aplica, o implementar versión cliente
    - Crear hook `useRotatingQR(ticket)` que retorna `{ qrData, secondsLeft }`
    - Implementar recálculo exacto al inicio de cada ventana de 30s con setInterval(1000)
    - _Requisitos: 5.1, 5.4_

  - [ ] 8.3 Implementar pantalla de detalle de ticket con QR rotativo
    - Crear `app/ticket/[id]/index.tsx` con query del ticket
    - Renderizar QR con `react-native-qrcode-svg` usando payload de `useRotatingQR`
    - Implementar indicador circular de progreso (ProgressRing) con segundos restantes
    - Implementar animación crossfade de 500ms al rotar el QR (Reanimated)
    - Mostrar datos del ticket: evento, tipo, venue, fecha, titular
    - _Requisitos: 5.1, 5.2, 5.3_

  - [x] 8.4 Escribir property test para determinismo TOTP (Property 6)
    - **Property 6: Determinismo TOTP**
    - Generar secretos TOTP arbitrarios y timestamps fijos dentro de la misma ventana
    - Verificar que múltiples llamadas a `generateDynamicQR` producen el mismo payload
    - **Valida: Requisitos 5.4**

  - [x]* 8.5 Escribir property test para rotación TOTP entre ventanas (Property 7)
    - **Property 7: Rotación TOTP entre ventanas**
    - Generar pares de timestamps donde ⌊t₁/30000⌋ ≠ ⌊t₂/30000⌋
    - Verificar que los códigos TOTP generados son diferentes
    - **Valida: Requisitos 5.2, 5.5**

  - [x]* 8.6 Escribir property test para estructura del payload QR (Property 8)
    - **Property 8: Estructura del payload QR**
    - Generar tickets arbitrarios con secretos TOTP válidos
    - Verificar que el payload es JSON válido con campos {ticketId, eventId, totp} y totp es string de 6 dígitos
    - **Valida: Requisitos 5.1**

- [ ] 9. Checkpoint — Verificar flujos mobile-user completos
  - Asegurar que todas las pruebas pasan, preguntar al usuario si surgen dudas.

- [x] 10. mobile-manager — Activación del escáner y caché cifrada

  - [x] 10.1 Implementar Scanner Store (Zustand) con estado completo
    - Crear `lib/stores/scanner.ts` con interfaz `ScannerState` del diseño
    - Implementar acciones: `activate`, `deactivate`, `scan`, `syncPending`, `refreshCacheNow`, `setConnectivity`, `clearLastResult`
    - Integrar con `@zeny/totp` para `computeTicketHash`, `lookupHash`, `isAlreadyScannedLocally`
    - _Requisitos: 6.1, 7.1, 8.1, 15.1_

  - [x] 10.2 Implementar descifrado de caché AES-256-GCM con HKDF
    - Crear `lib/scanner/crypto.ts` con `decryptCache(envelopeJson, rawToken, masterKey)`
    - Implementar derivación de clave: HKDF-SHA256(masterKey, salt, token_upper, 32 bytes) usando `@noble/hashes`
    - Implementar descifrado AES-256-GCM con AAD "zeny-scanner-cache-v1" usando `@noble/ciphers`
    - Generar y persistir master key (32 bytes aleatorios) en SecureStore si no existe
    - _Requisitos: 6.2, 6.5, 14.2, 14.3_

  - [x] 10.3 Implementar pantalla de activación del escáner
    - Crear `app/(scanner)/activate.tsx` con formulario de token (1-8 chars alfanuméricos)
    - Validar con `scannerTokenSchema` de Zod
    - Al enviar: POST /api/scanner/activate → recibir caché cifrada + channelToken + meta
    - Descifrar caché → almacenar en Scanner Store → navegar a `scan.tsx`
    - Manejar errores: token inválido, revocado, fallo GCM
    - _Requisitos: 6.1, 6.2, 6.3, 6.4, 6.5_

  - [ ]* 10.4 Escribir property test para integridad criptográfica round-trip (Property 4)
    - **Property 4: Integridad criptográfica (round-trip)**
    - Generar plaintexts JSON arbitrarios, cifrar con AES-256-GCM + HKDF, descifrar con misma clave
    - Verificar que plaintext original === resultado descifrado
    - **Valida: Requisitos 6.2**

  - [ ]* 10.5 Escribir property test para rechazo con clave incorrecta (Property 5)
    - **Property 5: Rechazo criptográfico con clave incorrecta**
    - Cifrar con un token, intentar descifrar con token diferente
    - Verificar que lanza error de autenticación GCM, nunca retorna datos parciales
    - **Valida: Requisitos 6.5**

- [x] 11. mobile-manager — Validación online de entradas

  - [x] 11.1 Implementar lógica de validación online
    - Crear `lib/scanner/online.ts` con `onlineValidation(parsed, rawQr)`
    - POST /api/scanner/verify con X-Scanner-Token header
    - Manejar respuestas: valid → registrar localmente, already_used → mostrar hora, invalid → mostrar razón
    - Implementar fallback a offline si error de red o 5xx (setConnectivity('degraded'))
    - Manejar 401 como token revocado → deactivate()
    - _Requisitos: 7.1, 7.2, 7.3, 7.4, 7.5, 15.2_

  - [x] 11.2 Implementar pantalla de escaneo con cámara
    - Crear `app/(scanner)/scan.tsx` con react-native-vision-camera y code scanner
    - Implementar `onCodeScanned` que invoca `scan()` del Scanner Store
    - Crear componente `ScannerHeader` con indicador de conectividad, contador de escaneos y pendientes
    - Crear componente `ScanResultOverlay` con pantallas de resultado (verde/naranja/rojo)
    - Auto-dismiss resultado válido tras 2 segundos
    - Prevenir escaneos múltiples mientras se muestra resultado (guard `lastResult.kind !== 'idle'`)
    - _Requisitos: 7.1, 7.2, 7.3, 7.4, 15.4, 18.3_

  - [ ]* 11.3 Escribir property test para rechazo de evento incorrecto (Property 9)
    - **Property 9: Rechazo de evento incorrecto**
    - Generar QR payloads con eventId diferente al del escáner activo
    - Verificar que retorna `{kind: 'invalid', reason: 'wrong_event'}` sin petición de red
    - **Valida: Requisitos 7.5**

- [x] 12. mobile-manager — Validación offline y SQLite

  - [x] 12.1 Implementar esquema SQLite para escaneos offline
    - Crear `lib/scanner/database.ts` con inicialización de tablas `used_tickets` y `pending_scans`
    - Implementar funciones: `recordUsed()`, `findUsed()`, `enqueueScan()`, `getUnsyncedScans()`, `markSynced()`
    - Crear índice `idx_pending_unsynced` para queries eficientes
    - _Requisitos: 8.1, 8.2, 8.3, 9.1_

  - [x] 12.2 Implementar lógica de validación offline
    - Crear `lib/scanner/offline.ts` con `offlineValidation(parsed)`
    - Computar hash: SHA-256(ticketId + eventId + pepper) usando `@noble/hashes` o `@zeny/totp.computeTicketHash`
    - Buscar hash en DecryptedCache (array.find en memoria para <50ms)
    - Comprobar used_tickets en SQLite
    - Si válido: registrar en used_tickets + encolar en pending_scans
    - _Requisitos: 8.1, 8.2, 8.3, 8.4, 8.5, 16.2_

  - [x] 12.3 Implementar función principal `scan()` con árbol de decisión
    - Crear `lib/scanner/scan.ts` con función `scan(qrPayload)` según diseño
    - Parsear QR → validar eventId → decidir ruta (online vs offline) según connectivity
    - Integrar con Scanner Store para actualizar `lastResult`, `scannedCount`, `pendingCount`
    - _Requisitos: 7.1, 7.5, 8.1, 15.1, 15.2_

  - [ ]* 12.4 Escribir property test para idempotencia de escaneo (Property 1)
    - **Property 1: Idempotencia de escaneo**
    - Generar tickets válidos arbitrarios, escanear dos veces consecutivas
    - Verificar que primer scan → valid, segundo scan → already_used
    - **Valida: Requisitos 8.6, 8.3**

  - [ ]* 12.5 Escribir property test para determinismo del hash (Property 2)
    - **Property 2: Determinismo del hash de ticket**
    - Generar ticketId, eventId y pepper arbitrarios
    - Verificar que `computeTicketHash` produce siempre el mismo hash SHA-256 de 64 chars hex
    - **Valida: Requisitos 8.1**

  - [ ]* 12.6 Escribir property test para árbol de decisión offline (Property 3)
    - **Property 3: Árbol de decisión offline**
    - Generar estados de caché y QR payloads arbitrarios
    - Verificar: hash en caché + no usado → valid; hash en caché + usado → already_used; hash no en caché → not_in_cache
    - **Valida: Requisitos 8.2, 8.3, 8.4**

- [x] 13. mobile-manager — Sincronización y conectividad

  - [x] 13.1 Implementar sync queue con retry exponencial
    - Crear `lib/scanner/sync.ts` con `syncPending()` que envía pending_scans a /api/scanner/sync
    - Implementar retry con backoff exponencial: [1s, 2s, 5s, 10s, 30s] máximo 5 intentos
    - Marcar registros como synced=1 tras éxito
    - _Requisitos: 9.1, 9.2, 9.3_

  - [x] 13.2 Implementar gestión de conectividad con NetInfo
    - Crear `lib/scanner/connectivity.ts` con hook `useConnectivity()`
    - Suscribirse a NetInfo para detectar desconexión → estado "offline"
    - Detectar timeout/5xx en fetch → estado "degraded"
    - Verificar reconexión con fetch exitoso → estado "online"
    - Al cambiar a online: disparar `syncPending()` automáticamente
    - _Requisitos: 15.1, 15.2, 15.3, 9.1_

  - [x] 13.3 Implementar indicador visual de conectividad
    - Actualizar `ScannerHeader` con indicador de estado: 🟢 online, 🟡 degraded, 🔴 offline
    - Mostrar contador de escaneos pendientes de sincronizar
    - Anunciar cambios de estado via AccessibilityInfo
    - _Requisitos: 15.4, 17.4_

- [x] 14. mobile-manager — Phoenix Channels en tiempo real

  - [x] 14.1 Implementar conexión a Phoenix Channel
    - Crear `lib/scanner/channel.ts` con `connectScannerChannel(channelToken, eventId, handlers)`
    - Configurar Phoenix Socket con reconnect backoff exponencial [1s, 2s, 5s, 10s]
    - Unirse a canal `scanner:{eventId}` con token de autenticación
    - Registrar handlers tipados para todos los eventos del canal
    - _Requisitos: 10.5, 6.3_

  - [x] 14.2 Implementar handlers de eventos del canal
    - Handler `ticket:invalidated`: eliminar entrada de DecryptedCache por hash
    - Handler `ticket:added`: añadir nueva entrada a DecryptedCache
    - Handler `token:revoked`: ejecutar deactivate() completo → navegar a menú
    - Handler `capacity:update`: actualizar contadores en ScannerHeader
    - Handler `door:message`: mostrar notificación toast del manager
    - Al reconectar: solicitar delta de caché (GET /api/scanner/cache/refresh)
    - _Requisitos: 10.1, 10.2, 10.3, 10.4, 10.5, 10.6_

  - [ ]* 14.3 Escribir property test para consistencia de caché ante eventos (Property 10)
    - **Property 10: Consistencia de caché ante eventos del canal**
    - Generar estados de caché y secuencias de eventos (invalidated/added)
    - Verificar que tras aplicar eventos, escaneos posteriores reflejan el estado actualizado
    - **Valida: Requisitos 10.1, 10.2**

  - [x] 14.4 Implementar limpieza completa al desactivar escáner
    - En `deactivate()`: limpiar DecryptedCache de memoria (null), eliminar datos de SecureStore, vaciar tablas SQLite
    - Desconectar Phoenix Channel
    - Resetear Scanner Store a estado inicial
    - _Requisitos: 14.5_

  - [ ]* 14.5 Escribir property test para limpieza al desactivar (Property 16)
    - **Property 16: Limpieza completa al desactivar escáner**
    - Generar estados arbitrarios del escáner (con caché, tickets usados, pendientes)
    - Ejecutar deactivate() y verificar: cache === null, SecureStore vacío, SQLite vacío
    - **Valida: Requisitos 14.5**

- [ ] 15. Checkpoint — Verificar flujos mobile-manager completos
  - Asegurar que todas las pruebas pasan, preguntar al usuario si surgen dudas.

- [x] 16. mobile-manager — Dashboard y gestión de eventos

  - [x] 16.1 Implementar pantalla de dashboard con eventos del manager
    - Crear `app/(tabs)/index.tsx` con query de eventos de la empresa (relay pagination)
    - Mostrar stats rápidos: total eventos, entradas vendidas, próximo evento
    - Crear componente `ManagerEventCard` con estado, fecha, venue, % vendido
    - _Requisitos: 18.2_

  - [x] 16.2 Implementar pantalla de detalle/edición de evento
    - Crear `app/event/[id]/index.tsx` con datos completos del evento
    - Implementar edición inline de campos básicos (título, descripción, visibilidad)
    - Crear sub-pantallas: `tickets.tsx` (gestión tipos entrada), `scanners.tsx` (tokens escáner), `stats.tsx`
    - _Requisitos: 18.2_

  - [x] 16.3 Implementar pantalla de empresa y managers
    - Crear `app/(tabs)/company.tsx` con datos de la empresa del usuario
    - Mostrar lista de managers con roles
    - _Requisitos: 18.2_

- [x] 17. Notificaciones push (mobile-user)

  - [x] 17.1 Implementar registro de push notifications
    - Crear `lib/push/register.ts` con `registerForPushNotifications()`
    - Solicitar permisos con `Notifications.requestPermissionsAsync()`
    - Obtener Expo Push Token y registrar en backend (mutation `registerPushToken`)
    - Manejar caso de permisos denegados (continuar sin push, no volver a pedir)
    - _Requisitos: 11.1, 11.4_

  - [x] 17.2 Implementar handler de notificaciones y deep linking
    - Crear `lib/push/handler.ts` con `useNotificationHandler()` hook
    - Implementar enrutamiento por tipo: purchase_confirmed → /ticket/{id}, event_reminder → /event/{id}
    - Integrar en `_layout.tsx` raíz
    - _Requisitos: 11.2, 11.3, 18.5_

  - [ ]* 17.3 Escribir property test para enrutamiento de notificaciones (Property 15)
    - **Property 15: Enrutamiento de notificaciones push**
    - Generar notificaciones con tipos válidos y IDs arbitrarios
    - Verificar que el enrutamiento es determinista: purchase_confirmed → /ticket/{id}, event_* → /event/{id}
    - **Valida: Requisitos 11.2, 11.3**

- [ ] 18. Feedback háptico y animaciones

  - [ ] 18.1 Implementar animaciones del escáner con Reanimated
    - Crear `lib/animations/scanner.ts` con shared values y worklets
    - Resultado VALID: fade-in + scale bounce (verde, 300ms ease-out)
    - Resultado INVALID: shake horizontal (rojo, 400ms spring)
    - Resultado ALREADY_USED: fade-in (naranja, 200ms linear)
    - Respetar `useReducedMotion()` — desactivar animaciones si activado
    - _Requisitos: 13.1, 13.2, 13.3, 13.4, 13.5_

  - [ ] 18.2 Implementar feedback háptico en ambas apps
    - Crear `lib/haptics/feedback.ts` con funciones tipadas por evento
    - Escáner: Success/Warning/Error según resultado
    - Botones primarios: impactAsync(Light)
    - Pull-to-refresh: impactAsync(Medium)
    - Tab switch: selectionAsync()
    - Respetar preferencia `hapticEnabled` del UI Store
    - _Requisitos: 13.1, 13.2, 13.3, 7.2, 7.3, 7.4_

  - [ ] 18.3 Implementar animación de rotación QR (mobile-user)
    - Crear animación crossfade de 500ms al cambiar el QR (Reanimated shared transition)
    - Implementar ProgressRing animado con countdown circular de 30s
    - Respetar `useReducedMotion()`
    - _Requisitos: 5.2, 5.3, 13.4, 13.5_

- [ ] 19. Accesibilidad

  - [ ] 19.1 Implementar accesibilidad en todas las pantallas
    - Añadir `accessibilityLabel` descriptivo a todos los elementos interactivos en ambas apps
    - Configurar `accessibilityRole` correcto (button, link, header, image)
    - Configurar `accessibilityState` para disabled, selected, checked
    - Asegurar touch targets mínimos de 44x44 puntos en todos los botones/links
    - _Requisitos: 17.1, 17.2, 17.3_

  - [ ] 19.2 Implementar anuncios de accesibilidad en el escáner
    - Usar `AccessibilityInfo.announceForAccessibility()` para resultados del escáner
    - Anunciar cambios de conectividad
    - Anunciar countdown del QR cada 10 segundos ("Quedan X segundos")
    - Soportar Dynamic Type (iOS) y font scaling (Android)
    - _Requisitos: 17.4, 17.5_

- [ ] 20. Checkpoint — Verificar cross-cutting concerns
  - Asegurar que todas las pruebas pasan, preguntar al usuario si surgen dudas.

- [ ] 21. Integración final y wiring

  - [ ] 21.1 Integrar todos los providers en _layout.tsx raíz de mobile-user
    - Orden de providers: ApolloProvider → StripeProvider → AuthGuard → i18nProvider
    - Conectar splash screen con hydrate del Auth Store
    - Registrar push notifications tras autenticación exitosa
    - Integrar useNotificationHandler en layout raíz
    - _Requisitos: 1.5, 11.1, 18.4_

  - [ ] 21.2 Integrar todos los providers en _layout.tsx raíz de mobile-manager
    - Orden de providers: ApolloProvider → AuthGuard → i18nProvider
    - Conectar splash screen con hydrate del Auth Store
    - Integrar navegación condicional: auth → tabs → scanner (fullscreen)
    - _Requisitos: 1.5, 18.3, 18.4_

  - [ ] 21.3 Conectar operaciones GraphQL con @zeny/api-client
    - Verificar que todas las queries/mutations usadas están definidas en `@zeny/api-client`
    - Añadir operaciones faltantes: `TICKET_QUERY`, `ORDER_STATUS_QUERY`, `PURCHASE_TICKETS_MUTATION`, `REGISTER_PUSH_TOKEN_MUTATION`
    - Ejecutar codegen para generar tipos TypeScript actualizados
    - _Requisitos: 4.1, 5.1, 11.1_

  - [ ] 21.4 Verificar flujo completo de compra → ticket → QR en mobile-user
    - Asegurar que tras compra exitosa, el ticket aparece en "Mis Entradas"
    - Verificar que el QR dinámico rota correctamente cada 30s
    - Verificar navegación desde notificación push a ticket
    - _Requisitos: 4.4, 5.1, 11.2_

  - [ ] 21.5 Verificar flujo completo de escáner en mobile-manager
    - Asegurar que activación → scan online → scan offline → sync funciona end-to-end
    - Verificar que Phoenix Channel actualiza caché en tiempo real
    - Verificar que desactivación limpia todo correctamente
    - _Requisitos: 6.1, 7.1, 8.1, 10.1, 14.5_

  - [ ]* 21.6 Escribir tests de integración para flujos completos
    - Test flujo auth: register → login → refresh → logout con MockedProvider
    - Test flujo compra: selección → mutation → polling → confirmación
    - Test flujo escáner: activate → scan online → fallback offline → sync
    - Test Phoenix Channel: mock Socket para verificar handlers
    - _Requisitos: 1.1, 4.1, 7.1, 8.1, 10.1_

- [ ] 22. Checkpoint final — Verificar integración completa
  - Asegurar que todas las pruebas pasan, preguntar al usuario si surgen dudas.

## Notes

- Las tareas marcadas con `*` son opcionales y pueden omitirse para un MVP más rápido
- Cada tarea referencia requisitos específicos para trazabilidad
- Los checkpoints aseguran validación incremental
- Los property tests validan propiedades universales de corrección definidas en el diseño
- Los tests unitarios validan ejemplos específicos y edge cases
- `@zeny/totp` ya tiene implementación parcial de: generateTOTP, computeTicketHash, lookupHash, isAlreadyScannedLocally — reutilizar donde sea posible
- Las operaciones GraphQL deben definirse en `@zeny/api-client`, no inline en componentes
- Todos los tokens se almacenan exclusivamente en SecureStore

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1", "1.2", "1.3"] },
    { "id": 1, "tasks": ["1.4", "3.1"] },
    { "id": 2, "tasks": ["2.1", "2.2", "2.3", "3.2"] },
    { "id": 3, "tasks": ["2.4", "2.5", "3.3", "3.4"] },
    { "id": 4, "tasks": ["5.1", "5.2", "5.3", "5.4"] },
    { "id": 5, "tasks": ["5.5", "5.6"] },
    { "id": 6, "tasks": ["6.1", "6.2", "6.3", "6.4", "10.1", "10.2", "16.1", "16.2", "16.3"] },
    { "id": 7, "tasks": ["7.1", "8.1", "10.3", "10.4", "10.5"] },
    { "id": 8, "tasks": ["7.2", "7.3", "8.2", "12.1"] },
    { "id": 9, "tasks": ["7.4", "7.5", "8.3", "8.4", "8.5", "8.6", "12.2"] },
    { "id": 10, "tasks": ["11.1", "12.3"] },
    { "id": 11, "tasks": ["11.2", "11.3", "12.4", "12.5", "12.6"] },
    { "id": 12, "tasks": ["13.1", "13.2", "14.1"] },
    { "id": 13, "tasks": ["13.3", "14.2", "14.4"] },
    { "id": 14, "tasks": ["14.3", "14.5", "17.1"] },
    { "id": 15, "tasks": ["17.2", "17.3", "18.1", "18.2", "18.3"] },
    { "id": 16, "tasks": ["19.1", "19.2"] },
    { "id": 17, "tasks": ["21.1", "21.2", "21.3"] },
    { "id": 18, "tasks": ["21.4", "21.5"] },
    { "id": 19, "tasks": ["21.6"] }
  ]
}
```
