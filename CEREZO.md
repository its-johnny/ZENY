# CEREZO.md — Handoff para la siguiente sesión

Contexto de la sesión de trabajo sobre el spec `mobile-apps-rewrite`.

---

## Qué se hizo en esta sesión

1. **Creación del spec completo** (`.kiro/specs/mobile-apps-rewrite/`):
   - `design.md` — ya existía, se actualizó con 16 correctness properties formales
   - `requirements.md` — 18 requisitos EARS en español
   - `tasks.md` — 22 tareas top-level, 50+ sub-tareas, dependency graph de 20 waves

2. **Review del código existente** — se verificó que ambas apps (mobile-user, mobile-manager) ya tenían ~85% de la implementación funcional hecha en sesiones anteriores.

3. **Correcciones de TypeScript**:
   - `Link` de expo-router 55 + React 19 ya no acepta `children` como JSX element → cambiado a `router.push()` con `Pressable`
   - `StripeAppProvider` — tipo `ReactNode` → `ReactElement` cast
   - `jest.mock` en tests — faltaba importar `jest` de `@jest/globals`
   - `react-test-renderer` version mismatch (19.2.6 → 19.2.0)
   - Onboarding test assertion (`@onboarding_completed` → `onboarding_completed`)

4. **Verificación final**:
   - `mobile-user`: 15 suites, 81 tests ✅, typecheck ✅
   - `mobile-manager`: 3 suites, 22 tests ✅, typecheck ✅

5. **Problema con `task_update`**: hay un file lock en `C:\Users\sellm\.kiro\tasks\df668fa8e150ce15\mobile-apps-rewrite.meta.json` que impide actualizar el estado de las tareas. Probablemente otro proceso de Kiro lo tiene abierto. Solución: cerrar y reabrir Kiro, o actualizar manualmente el tasks.md.

---

## Estado actual de las tareas (real vs tasks.md)

El tasks.md muestra 35/95 completadas, pero en realidad hay más implementadas que no se pudieron marcar por el file lock. Estado real:

### ✅ Completado (código + tests verificados)

- **Fase 1** (Scaffolding): 1.1–1.4 ✅
- **Fase 2** (Infraestructura): 2.1–2.5 ✅
- **Fase 3** (i18n): 3.1–3.4 ✅
- **Fase 5** (Auth): 5.1–5.6 ✅
- **Fase 6** (Eventos mobile-user): 6.1–6.4 ✅
- **7.1** Purchase Store ✅
- **8.2** QR generation (lib/qr/generate.ts) ✅
- **10.1–10.2** Scanner Store + crypto ✅
- **16.1–16.3** Manager dashboard ✅
- **Properties 6, 7, 8, 11, 12, 13, 14** ✅ (7/16 properties hechos)

### ❌ Falta por hacer

#### Property tests ✅ (9/9 — TODOS PASAN)

Fix aplicado: `@noble/.*` añadido a `transformIgnorePatterns` en `apps/mobile-manager/package.json`. P15 creado nuevo.

| Task | Property | Archivo | Estado |
|------|----------|---------|--------|
| 10.4 | P4: Crypto round-trip | `cache-crypto-roundtrip.property.test.ts` | ✅ |
| 10.5 | P5: Rechazo clave incorrecta | `cache-crypto-wrong-key.property.test.ts` | ✅ |
| 11.3 | P9: Rechazo evento incorrecto | `wrong-event-rejection.property.test.ts` | ✅ |
| 12.4 | P1: Idempotencia escaneo | `scan-idempotency.property.test.ts` | ✅ |
| 12.5 | P2: Determinismo hash | `ticket-hash-determinism.property.test.ts` | ✅ |
| 12.6 | P3: Árbol decisión offline | `offline-decision-tree.property.test.ts` | ✅ |
| 14.3 | P10: Consistencia caché canal | `cache-consistency-channel.property.test.ts` | ✅ |
| 14.5 | P16: Limpieza al desactivar | `deactivate-cleanup.property.test.ts` | ✅ |
| 17.3 | P15: Enrutamiento notificaciones | `notification-routing.property.test.ts` | ✅ |

#### Implementación pendiente

| Task | Qué | Estado del código |
|------|-----|-------------------|
| 7.2 | Pantalla selección entradas + pago | `app/event/[id]/purchase.tsx` YA EXISTE |
| 7.3 | Pantalla confirmación compra | `app/purchase/[orderId]/confirmation.tsx` YA EXISTE |
| 8.1 | Tickets Store + pantalla | `app/(tabs)/tickets.tsx` YA EXISTE |
| 8.3 | Pantalla ticket con QR rotativo | `app/ticket/[id]/index.tsx` YA EXISTE |
| 10.3 | Pantalla activación escáner | `app/(scanner)/activate.tsx` YA EXISTE |
| 11.1 | Validación online | `lib/scanner/store.ts` → `onlineScan()` YA EXISTE |
| 11.2 | Pantalla escaneo cámara | `app/(scanner)/scan.tsx` YA EXISTE |
| 12.1 | SQLite schema | `lib/scanner/local-log.ts` YA EXISTE |
| 12.2 | Validación offline | `lib/scanner/store.ts` → `offlineScan()` YA EXISTE |
| 12.3 | Función scan() | `lib/scanner/store.ts` → `scan()` YA EXISTE |
| 13.1 | Sync queue | `lib/scanner/store.ts` → `syncPending()` YA EXISTE |
| 13.2 | Gestión conectividad | `lib/scanner/store.ts` → `setConnectivity()` YA EXISTE |
| 13.3 | Indicador visual conectividad | Parcial en scan.tsx (ScannerHeader) |
| 14.1 | Phoenix Channel | `lib/scanner/channel.ts` YA EXISTE |
| 14.2 | Handlers canal | `lib/scanner/store.ts` → `subscribeChannel()` YA EXISTE |
| 14.4 | Limpieza al desactivar | `lib/scanner/store.ts` → `deactivate()` YA EXISTE |
| 17.1 | Push notifications | `lib/notifications/index.ts` YA EXISTE |
| 17.2 | Handler notificaciones | `hooks/useNotifications.ts` YA EXISTE |
| **18.1** | **Animaciones escáner (Reanimated)** | ✅ `lib/animations/scanner.ts` creado |
| **18.2** | **Feedback háptico** | ✅ `lib/haptics/feedback.ts` creado (ambas apps) |
| **18.3** | **Animación rotación QR** | ✅ `lib/animations/qr-rotation.ts` creado |
| **19.1** | **Accesibilidad pantallas** | ✅ labels + touch targets 44x44 en scan.tsx |
| **19.2** | **Anuncios accesibilidad escáner** | ✅ `AccessibilityInfo.announceForAccessibility()` |
| 21.1–21.6 | Integración final | Providers ya están wired, falta verificación E2E |

---

## Trabajo real pendiente (priorizado)

### ~~Prioridad 1: Property tests (9 tests)~~ ✅ COMPLETADO
Fix: añadido `@noble/.*` a `transformIgnorePatterns` + `testPathIgnorePatterns: ["__helpers__"]`. P15 creado en `mobile-user/__tests__/properties/notification-routing.property.test.ts` con módulo `lib/notifications/router.ts`.

### ~~Prioridad 2: Animaciones (18.1–18.3)~~ ✅ COMPLETADO
- `apps/mobile-manager/lib/animations/scanner.ts` — hook `useScannerAnimations()` con Reanimated
- `apps/mobile-user/lib/animations/qr-rotation.ts` — hook `useQRRotationAnimation(qrData)` con crossfade
- `apps/mobile-manager/lib/haptics/feedback.ts` — módulo centralizado scanner
- `apps/mobile-user/lib/haptics/feedback.ts` — módulo centralizado user
- Todos respetan `useReducedMotion()`

### ~~Prioridad 3: Accesibilidad (19.1–19.2)~~ ✅ COMPLETADO
- `accessibilityLabel` en todos los botones interactivos de scan.tsx
- `AccessibilityInfo.announceForAccessibility()` en resultados del escáner
- Touch targets mínimos 44x44 en torch, sync, exit, grant permission
- `accessibilityState` en toggle de linterna
- Haptics centralizados integrados en scan.tsx

### Prioridad 4: Integración (21.x) — PENDIENTE
- Verificar que providers están en orden correcto en ambos `_layout.tsx`
- Verificar que GraphQL operations están en `@zeny/api-client`
- Tests de integración (21.6)

---

## Notas técnicas importantes

- **File lock en task_update**: El archivo `.kiro/tasks/.../mobile-apps-rewrite.meta.json` se bloquea frecuentemente. Si `task_update` falla con EPERM, esperar o reiniciar Kiro.
- **Expo Router 55 + React 19**: `Link` no acepta `children` como JSX. Usar `router.push()` con `Pressable` o texto directo como child string.
- **StripeProvider**: Requiere `ReactElement` como children, no `ReactNode`. Usar cast.
- **jest.mock**: En archivos que importan de `@jest/globals`, hay que importar `jest` explícitamente: `import { jest } from '@jest/globals'`
- **Scanner crypto**: `lib/scanner/cache.ts` usa `@noble/ciphers` (gcm) y `@noble/hashes` (hkdf, sha256). Para tests de crypto, se puede importar directamente sin mocks.
- **Scanner store**: Es un Zustand store completo con state machine. Para tests, usar `useScanner.getState()` y `useScanner.setState()`.
- **SQLite en tests**: `expo-sqlite` necesita mock. El store usa `openDatabaseAsync` → mock con objetos que implementen `runAsync`, `getFirstAsync`, `getAllAsync`, `execAsync`.
- **✅ @noble/ciphers ESM issue RESUELTO**: Se añadió `@noble/.*` al `transformIgnorePatterns` en `apps/mobile-manager/package.json`. Los 8 property tests del scanner ahora pasan correctamente. También se añadió `testPathIgnorePatterns: ["__helpers__"]` para evitar que Jest intente ejecutar el helper como suite.

---

## Comandos útiles

```bash
# Typecheck ambas apps
pnpm exec nx run mobile-user:typecheck
pnpm exec nx run mobile-manager:typecheck

# Tests
pnpm exec nx run mobile-user:test
pnpm exec nx run mobile-manager:test

# Tests específicos (property tests)
pnpm exec nx run mobile-user:test -- --testPathPattern="properties"
pnpm exec nx run mobile-manager:test -- --testPathPattern="properties"

# Lint
pnpm exec nx run mobile-user:lint
pnpm exec nx run mobile-manager:lint
```

---

## Archivos clave

```
apps/mobile-user/
├── lib/qr/generate.ts          # TOTP + QR generation (Properties 6,7,8)
├── lib/stores/purchase.ts      # Purchase flow (Property 12)
├── lib/auth/token-store.ts     # Auth store (Zustand)
├── lib/validation/schemas.ts   # Zod schemas (Property 11)
├── lib/notifications/          # Push notification handlers + router
├── lib/animations/qr-rotation.ts  # QR crossfade animation (Reanimated)
├── lib/haptics/feedback.ts     # Centralized haptic feedback
├── __tests__/properties/       # 8 property tests (incluye P15)
└── __tests__/stores/           # Purchase store unit tests

apps/mobile-manager/
├── lib/scanner/store.ts        # Scanner state machine (Properties 1,3,9,16)
├── lib/scanner/cache.ts        # AES-256-GCM + HKDF (Properties 4,5)
├── lib/scanner/channel.ts      # Phoenix Channel (Property 10)
├── lib/scanner/local-log.ts    # SQLite offline log (Property 2)
├── lib/scanner/api.ts          # Scanner REST API client
├── lib/scanner/master-key.ts   # Master key management
├── lib/animations/scanner.ts   # Scanner animations (Reanimated)
├── lib/haptics/feedback.ts     # Centralized haptic feedback
└── __tests__/properties/       # 8 property tests (P1–P5, P9, P10, P16)
```
