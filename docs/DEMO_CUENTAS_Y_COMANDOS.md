# Demo TFG — Cuentas y comandos

Guía rápida para la defensa. Detalle operativo: [DEMO_START.md](./DEMO_START.md).

## Contraseñas normalizadas

| Rol | Contraseña |
|-----|------------|
| Superadmin, soporte, company admin | `Admin123!` |
| Manager (puerta / escáner) | `Manager123!` |
| Usuario (comprador) | `User123!` |

Dominio de cuentas ZENY: **`@zeny.es`** (no usar `@zeny.app`).

---

## 1. Cuentas para la demo en vivo

Evento principal: **Noches de Verano Festival 2025** (*Noches de Verano Producciones*).

| Rol | Email | Contraseña | Empresa | Uso |
|-----|-------|------------|---------|-----|
| **Usuario** | `user@zeny.es` | `User123!` | — | Comprar → ticket QR |
| **Manager** | `manager@zeny.es` | `Manager123!` | Noches de Verano | Tab Manager → **`FEST01`** → escanear |
| **Superadmin** | `admin@zeny.es` | `Admin123!` | ZENY | Backoffice http://localhost:3000/backoffice |

**Tokens escáner:** `FEST01` (principal), `FEST02`, `TEAT01`, `NEON01`, `WIZK01`.

**Flujo alternativo:** `javier.moreno@gmail.com` / `User123!` + `pablo.ruiz@nochesdeverano.es` / `Manager123!`.

---

## 2. Todas las cuentas disponibles (seed `demo.exs`)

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

**12 usuarios**, **4 empresas** en el seed.

---

## Comandos (orden: API → web → móvil)

```powershell
.\scripts\start_demo.ps1

bash run_in_api.sh mix run priv/repo/seeds/demo.exs
bash run_in_api.sh mix search.reindex

pnpm exec nx run web:dev
pnpm exec nx run mobile-demo:start -- --dev-client --host lan

# Primera vez / instalar en móvil (USB)
pnpm exec nx run mobile-demo:android

# ADB (C:\platform-tools)
$env:Path = "C:\platform-tools;" + $env:Path
adb devices
adb reverse tcp:4000 tcp:4000
adb reverse tcp:8081 tcp:8081
```

## URLs

| Servicio | URL |
|----------|-----|
| API / health | http://localhost:4000/health |
| Web | http://localhost:3000 |
| Backoffice | http://localhost:3000/backoffice |

## DEMO_MODE

- `DEMO_MODE=true` en `.env` → `GET /health` → `demo_checkout: true`.
- Compra móvil: mutación `confirmDemoOrder`.

## Cosas a tener en cuenta

1. Re-seed el día de la demo (tokens `FEST01` relativos a “hoy”).
2. **Móvil por USB (recomendado en demo):**
   - En `apps/mobile-demo/.env` usa **`http://localhost:4000/graphql`** y **`ws://localhost:4000`** (no la IP LAN).
   - La API corre en **WSL**; `adb reverse` llega a Windows, no a WSL directamente. Arranca el puente:
     ```powershell
     $wslIp = (wsl -e hostname -I).Trim().Split(' ')[0]
     $env:ZENY_WSL_API_HOST = $wslIp
     node scripts/wsl-api-bridge.mjs
     ```
     (o usa `.\scripts\start_demo.ps1`, que lo levanta automáticamente).
   - Tras conectar el cable: `adb reverse tcp:4000 tcp:4000` y `adb reverse tcp:8081 tcp:8081`.
   - Comprueba desde el móvil: `adb shell curl -s http://127.0.0.1:4000/health` → `healthy` (no "Empty reply").
3. **Móvil por Wi‑Fi (sin cable, recomendado en demo móvil):**
   - Móvil y PC en la **misma red Wi‑Fi**.
   - Ejecuta **`.\scripts\mobile-wifi.ps1`** (actualiza `.env` con tu IP LAN y arranca el puente en `0.0.0.0:4000`).
   - Reinicia Metro: `pnpm exec nx run mobile-demo:start -- --dev-client --host lan --clear`.
   - Comprueba en el móvil (navegador): `http://<IP-PC>:4000/health` → `healthy`.
   - Si no conecta, abre el puerto **4000** en el firewall de Windows (red privada).
   - **No necesitas** `adb reverse` en Wi‑Fi.
4. Dev client obligatorio (no Expo Go). Metro: `pnpm exec nx run mobile-demo:start -- --dev-client --host lan`.
5. Tras re-seed, contraseñas se normalizan con `sync_demo_password` (`Admin123!` / `Manager123!` / `User123!`).
6. Ticket → `USED` tras escaneo en ~3 s (polling).
7. **UI móvil:** tab bar y botones inferiores respetan safe area (gestos Android). Si el banner “Backend apagado” aparece, suele ser cable suelto (USB) o API/puente caídos — en Wi‑Fi usa `mobile-wifi.ps1`.
8. Plan B: `docs/demo-qr-codes/` y `docs/DEMO_VIDEO_SCRIPT.md`.

## Readiness

| Pieza | Estado |
|-------|--------|
| API + demo checkout | OK |
| Web + backoffice | OK |
| mobile-demo | OK |
