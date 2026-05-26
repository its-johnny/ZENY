# Demo TFG — Cuentas y comandos

Guía rápida para la defensa. Detalle operativo: [DEMO_START.md](./DEMO_START.md).

## Cuentas para la demo en vivo

| Rol | Email | Contraseña | Uso |
|-----|-------|------------|-----|
| **Usuario** | `user@zeny.es` | `User1234!` | Comprar entrada, ver ticket QR |
| **Manager / escáner** | `manager@zeny.es` | `Manager1234!` | Tab Manager → activar `FEST01` → escanear |
| **Superadmin** | `admin@zeny.es` | `Admin1234!` | Backoffice `http://localhost:3000/backoffice` |

**Token escáner (festival):** `FEST01` (también `FEST02`, `TEAT01`, `NEON01`, `WIZK01`).

## Todas las cuentas del seed demo

| Rol | Email | Contraseña |
|-----|-------|------------|
| Superadmin | `admin@zeny.app` | `Admin123!` |
| Superadmin (memorable) | `admin@zeny.es` | `Admin1234!` |
| Soporte | `soporte@zeny.app` | `Admin123!` |
| Company admin | `carlos.garcia@nochesdeverano.es` | `Admin123!` |
| Company admin | `elena.martinez@teatrolopevega.es` | `Admin123!` |
| Company admin | `miguel.lopez@madridsports.es` | `Admin123!` |
| Company admin | `lucia.fernandez@neonclub.es` | `Admin123!` |
| Manager | `pablo.ruiz@nochesdeverano.es` | `Admin123!` |
| Manager (memorable) | `manager@zeny.es` | `Manager1234!` |
| Manager | `ana.sanchez@teatrolopevega.es` | `Admin123!` |
| Usuario | `user@zeny.es` | `User1234!` |
| Usuario | `javier.moreno@gmail.com` | `User1234!` |
| Usuario | `sofia.diaz@outlook.es` | `User1234!` |
| Usuario | `david.hernandez@yahoo.es` | `User1234!` |

## Comandos (orden: API → web → móvil)

```powershell
# 1. Stack completo (Docker + migrate + seed + API + web + Expo Metro)
.\scripts\start_demo.ps1

# Solo re-seed sin reiniciar todo
bash run_in_api.sh mix run priv/repo/seeds/demo.exs
bash run_in_api.sh mix search.reindex

# 2. API manual (WSL)
docker compose -f infrastructure/docker/docker-compose.yml up -d
bash run_in_api.sh mix ecto.migrate
bash run_in_api.sh mix seed.demo
bash run_in_api.sh mix phx.server

# 3. Web
pnpm exec nx run web:dev

# 4. Móvil (dev client — NO Expo Go)
pnpm exec nx run mobile-demo:start -- --dev-client --host lan

# Primera vez: compilar dev client en el teléfono (USB + Android Studio)
pnpm exec nx run mobile-demo:android

# Android USB sin depender de la WiFi
adb reverse tcp:4000 tcp:4000
adb reverse tcp:8081 tcp:8081
```

## URLs

| Servicio | URL |
|----------|-----|
| API / health | http://localhost:4000/health |
| GraphiQL | http://localhost:4000/graphiql |
| Web + backoffice | http://localhost:3000 |
| Backoffice | http://localhost:3000/backoffice |

## DEMO_MODE (compras sin Stripe)

- En **dev**, el checkout demo está activo por defecto (`DEMO_MODE` distinto de `false`).
- Debe figurar `DEMO_MODE=true` en el `.env` de la raíz.
- Comprobar: `GET http://localhost:4000/health` → `"capabilities": { "demo_checkout": true }`.
- La app móvil usa la mutación `confirmDemoOrder` (no Stripe en `mobile-demo`).

## Cosas a tener en cuenta (por si acaso)

1. **Re-seed el día de la demo** — los tokens `FEST01`… usan ventana de validez relativa a “hoy”.
2. **Móvil físico** — `apps/mobile-demo/.env` debe apuntar a la **IP LAN** del PC (no `localhost`), o usar `adb reverse`.
3. **Dev client obligatorio** — Expo Go no soporta cámara del escáner ni bloqueo de capturas.
4. **DEMO_MODE** — sin `demo_checkout: true` en `/health`, la compra en móvil falla.
5. **Estado USED en el ticket** — tras escanear, la app del usuario actualiza en ~3 s (polling); no es WebSocket instantáneo.
6. **PowerShell como Administrador** — para el port-forward del puerto 4000 (WSL → Windows).
7. **Anti-captura** — probar en el móvil real; no es infalible en todas las ROMs.
8. **Plan B** — QR estáticos en `docs/demo-qr-codes/` y guion de vídeo en `docs/DEMO_VIDEO_SCRIPT.md`.
9. **Reset limpio** — `.\scripts\demo-reset.ps1 -Force` si la BD queda inconsistente.

## Readiness (resumen)

| Pieza | Estado |
|-------|--------|
| API (TOTP, verify, demo checkout) | OK |
| Web (compra, dashboard, backoffice) | OK |
| mobile-demo (compra, ticket, escáner) | OK |
| Tiempo real ticket tras escaneo | Polling ~3 s (implementado) |
| Búsqueda eventos en móvil | Filtro local en listado |
