# Demo TFG — Guía completa (cuentas, deploy solo, troubleshooting)

Documento principal para la defensa. Arranque detallado: [DEMO_START.md](./DEMO_START.md). Chuleta: [MOBILE_DEMO_CHEATSHEET.md](./MOBILE_DEMO_CHEATSHEET.md).

---

## Checklist día D (5 minutos antes)

1. PC encendido, Docker Desktop activo, WSL2 OK.
2. Re-seed demo (tokens escáner relativos a “hoy”):
   ```powershell
   bash run_in_api.sh mix run priv/repo/seeds/demo.exs
   bash run_in_api.sh mix search.reindex
   ```
3. Comprobar API: http://localhost:4000/health → `healthy` y `demo_checkout: true`.
4. Elegir conectividad móvil:
   - **Wi‑Fi (recomendado, sin cable):** `.\scripts\mobile-wifi.ps1` + Metro con `--host lan`.
   - **USB:** `adb reverse` + `.env` con `localhost:4000` + puente WSL (ver abajo).
5. Dev client instalado en el móvil (no Expo Go).
6. Cuentas memorizadas: `user@zeny.es` / `User123!`, `manager@zeny.es` / `Manager123!`, token **`FEST01`**.

---

## Contraseñas normalizadas

| Rol | Contraseña |
|-----|------------|
| Superadmin, soporte, company admin | `Admin123!` |
| Manager (puerta / escáner) | `Manager123!` |
| Usuario (comprador) | `User123!` |

Dominio de cuentas ZENY: **`@zeny.es`** (no usar `@zeny.app`).

---

## Cuentas para la demo en vivo

Evento principal: **Noches de Verano Festival 2025** (*Noches de Verano Producciones*).

| Rol | Email | Contraseña | Uso |
|-----|-------|------------|-----|
| **Usuario** | `user@zeny.es` | `User123!` | Comprar → Mis tickets → QR |
| **Manager** | `manager@zeny.es` | `Manager123!` | Tab Manager → activar **`FEST01`** → escanear |
| **Superadmin** | `admin@zeny.es` | `Admin123!` | http://localhost:3000/backoffice |

**Tokens escáner:** `FEST01` (principal), `FEST02`, `TEAT01`, `NEON01`, `WIZK01`.

**Flujo alternativo:** `javier.moreno@gmail.com` / `User123!` + `pablo.ruiz@nochesdeverano.es` / `Manager123!`.

Tabla completa del seed (12 usuarios, 4 empresas): sección final de este documento.

---

## Deploy solo — Windows (orden recomendado)

### 1. Stack completo (una terminal)

```powershell
cd C:\Users\sellm\Documents\ZENY
.\scripts\start_demo.ps1
```

Arranca Docker, API (WSL), web `:3000`, seed demo e imprime cuentas. Deja la API en WSL escuchando en `:4000`.

### 2. Puente API Windows ↔ WSL (obligatorio en Windows)

La API corre en **WSL**; el móvil (USB o Wi‑Fi) habla con **Windows**. El script `start_demo.ps1` intenta levantar `scripts/wsl-api-bridge.mjs`. Si no está activo:

```powershell
$wslIp = (wsl -e hostname -I).Trim().Split(' ')[0]
$env:ZENY_WSL_API_HOST = $wslIp
node scripts/wsl-api-bridge.mjs
```

Para **Wi‑Fi**, usa el script que configura todo:

```powershell
.\scripts\mobile-wifi.ps1
```

(Escribe `apps/mobile-demo/.env` con tu IP LAN y arranca el puente en `0.0.0.0:4000`.)

### 3. Metro / dev client

```powershell
pnpm exec nx run mobile-demo:start -- --dev-client --host lan --clear
```

- **`--dev-client`**: obligatorio (no Expo Go).
- **`--host lan`**: el móvil en Wi‑Fi alcanza Metro por IP del PC.
- **`--clear`**: tras cambiar `.env` o i18n.

### 4. Instalar APK debug (primera vez o sin Metro)

```powershell
pnpm exec nx run mobile-demo:android
```

APK generado: `apps/mobile-demo/android/app/build/outputs/apk/debug/app-debug.apk`  
Package: `es.zeny.demo`

---

## Conectividad móvil: Wi‑Fi vs USB

### Opción A — Wi‑Fi (recomendada en demo)

1. Móvil y PC en la **misma red**.
2. `.\scripts\mobile-wifi.ps1`
3. Reiniciar Metro: `pnpm exec nx run mobile-demo:start -- --dev-client --host lan --clear`
4. En el navegador del móvil: `http://<IP-PC>:4000/health` → `healthy`
5. Firewall Windows: permitir **4000** (y **8081** para Metro) en red privada.
6. **No** hace falta `adb reverse`.

`.env` resultante (ejemplo):

```env
EXPO_PUBLIC_API_URL=http://192.168.1.137:4000/graphql
EXPO_PUBLIC_WS_URL=ws://192.168.1.137:4000
```

### Opción B — USB + adb reverse

1. `apps/mobile-demo/.env` con **`localhost`**:

```env
EXPO_PUBLIC_API_URL=http://localhost:4000/graphql
EXPO_PUBLIC_WS_URL=ws://localhost:4000
```

2. Puente WSL activo (ver arriba).
3. ADB (`C:\platform-tools` en PATH):

```powershell
adb devices
adb reverse tcp:4000 tcp:4000
adb reverse tcp:8081 tcp:8081
```

4. Comprobar desde el móvil: `adb shell curl -s http://127.0.0.1:4000/health` → JSON `healthy` (no "Empty reply").

---

## URLs locales

| Servicio | URL |
|----------|-----|
| API / health | http://localhost:4000/health |
| GraphiQL | http://localhost:4000/graphiql |
| Web | http://localhost:3000 |
| Backoffice | http://localhost:3000/backoffice |
| Mailhog | http://localhost:8025 |

---

## Flujo demo móvil (mobile-demo)

1. Login `user@zeny.es` / `User123!`
2. Eventos → comprar entrada (demo checkout, sin Stripe)
3. **Mis tickets** → abrir ticket → QR TOTP (rota ~30 s)
4. Cerrar sesión o segunda sesión: `manager@zeny.es` / `Manager123!`
5. Tab **Manager** → activar escáner con **`FEST01`**
6. **Scanner:** viewfinder con línea animada; escanear QR del ticket → **VÁLIDO**
7. (Opcional) Modo avión → escaneo **VÁLIDO OFFLINE** → reconectar → **Sincronizar**
8. Volver a ticket usuario → estado **USED** (~3 s polling)

### Scanner — qué esperar

- **QR de ticket ZENY:** JSON con `ticketId`, `eventId`, `totp` (6 dígitos).
- **QR ajeno** (supermercado, URL, WiFi): mensaje **NO ES ENTRADA ZENY** + vibración de aviso (no bloquea la app).
- **Ticket otro evento:** “Esta entrada es de otro evento”.
- Cooldown ~2,5 s para no re-escanear el mismo código en bucle.

Plan B QR impresos: `docs/demo-qr-codes/`.

---

## DEMO_MODE y compras

- `DEMO_MODE=true` en `.env` (raíz) → `GET /health` → `capabilities.demo_checkout: true`.
- Móvil: `confirmDemoOrder` tras crear la orden (sin Stripe en `mobile-demo`).

---

## Cambios recientes (Mayo 2026) — qué tener en cuenta

| Área | Detalle |
|------|---------|
| **Tickets GraphQL** | `myTickets` usa conexión Relay (`first`/`after`, `edges.node`). Detalle `ticket(id)` acepta IDs Relay globales (`VGlja2V0Om...`). |
| **UI tickets** | Códigos cortos en lista; safe area en tabs y scroll; i18n ES/EN. |
| **Bot detection** | Cliente móvil envía cabecera `X-ZENY-Client` (evita 403 en login desde app). |
| **Scanner UX** | Viewfinder animado; clasificación `foreign_qr` vs ticket dañado; haptics. |
| **Backend Windows** | Siempre puente WSL para `:4000` desde móvil físico. |

---

## Troubleshooting rápido

| Síntoma | Causa probable | Solución |
|---------|----------------|----------|
| Banner “Backend apagado” | Puente caído o `.env` incorrecto | `mobile-wifi.ps1` o puente + `adb reverse` |
| `Empty reply` en health (USB) | Sin puente WSL | `node scripts/wsl-api-bridge.mjs` |
| Metro no arranca puerto 8081 | Proceso zombie | Matar proceso en 8081; Metro `--clear` |
| Login 403 | Bot detection | Reiniciar app (parche fetch activo) |
| Tickets vacíos | Query antigua / sin seed | Re-seed + `api-client` codegen si tocaste GraphQL |
| Detalle ticket error | ID Relay | Actualizar app (fix `ticket_resolver`) |
| QR supermercado | Esperado | “NO ES ENTRADA ZENY” — usar ticket de la app |
| Token FEST01 inválido | Seed viejo | `mix run priv/repo/seeds/demo.exs` |

Reset completo demo:

```powershell
.\scripts\demo-reset.ps1 -Force
```

---

## Comandos de verificación

```powershell
# API
curl http://localhost:4000/health

# Frontend móvil
pnpm exec nx run mobile-demo:lint
pnpm exec nx run mobile-demo:typecheck
pnpm exec nx run mobile-demo:test

# Backend (tras cambios API)
bash run_in_api.sh mix test.fast
```

---

## Todas las cuentas del seed (`demo.exs`)

| Rol global | Rol empresa | Email | Contraseña | Empresa |
|------------|-------------|-------|------------|---------|
| SUPERADMIN | — | `admin@zeny.es` | `Admin123!` | — |
| SUPPORT | — | `soporte@zeny.es` | `Admin123!` | — |
| USER | COMPANY_ADMIN | `carlos.garcia@nochesdeverano.es` | `Admin123!` | Noches de Verano Producciones |
| USER | COMPANY_ADMIN | `elena.martinez@teatrolopevega.es` | `Admin123!` | Teatro Lope de Vega |
| USER | COMPANY_ADMIN | `miguel.lopez@madridsports.es` | `Admin123!` | Madrid Sports Events |
| USER | COMPANY_ADMIN | `lucia.fernandez@neonclub.es` | `Admin123!` | Neon Club Madrid |
| USER | MANAGER | `pablo.ruiz@nochesdeverano.es` | `Manager123!` | Noches de Verano Producciones |
| USER | MANAGER | `manager@zeny.es` | `Manager123!` | Noches de Verano Producciones |
| USER | MANAGER | `ana.sanchez@teatrolopevega.es` | `Manager123!` | Teatro Lope de Vega |
| USER | — | `user@zeny.es` | `User123!` | — |
| USER | — | `javier.moreno@gmail.com` | `User123!` | — |
| USER | — | `sofia.diaz@outlook.es` | `User123!` | — |
| USER | — | `david.hernandez@yahoo.es` | `User123!` | — |

---

## Readiness

| Pieza | Estado |
|-------|--------|
| API + demo checkout | OK |
| Web + backoffice | OK |
| mobile-demo (tickets, scanner, Wi‑Fi/USB) | OK |
| Guion / vídeo plan B | `docs/DEMO_SCRIPT.md`, `docs/DEMO_VIDEO_SCRIPT.md` |
