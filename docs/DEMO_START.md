# Arranque de la demo TFG

Guía para levantar el stack completo de demostración: infraestructura Docker, API Phoenix, web unificada (incluye `/backoffice/*` en el puerto **3000**) y app Expo `mobile-demo`.

## Comando recomendado

**Windows (PowerShell):**

```powershell
.\scripts\start_demo.ps1
```

**Linux / macOS / WSL:**

```bash
./scripts/start_demo.sh
```

Opciones:

- `-SkipMigrations` — no ejecuta `ecto.migrate`
- `-SkipSeed` — no ejecuta `mix seed.demo` ni reindex (la base debe existir)

Al finalizar, el script imprime URLs y **cuentas de prueba** (superadmin, manager, usuario, tokens de escáner).

## Qué arranca cada script

| Script | Docker | API | Web | Expo mobile-demo | Seed demo |
|--------|--------|-----|-----|------------------|-----------|
| `scripts/start_demo.ps1` / `.sh` | Sí | Sí | Sí (`web:dev`) | Sí | Sí (por defecto) |
| `scripts/start-local.ps1` / `.sh` | Sí | Sí | Sí | No | No |
| `start.ps1` (menú, tecla **T**) | Delega a `start_demo` | — | — | — | — |

No existe un servidor backoffice en `:3001`. La administración está en `http://localhost:3000/backoffice`.

## URLs locales

| Servicio | URL |
|----------|-----|
| API | http://localhost:4000 |
| GraphiQL | http://localhost:4000/graphiql |
| Web (público + dashboard) | http://localhost:3000 |
| Backoffice | http://localhost:3000/backoffice |
| Mailhog | http://localhost:8025 |

## Cuentas demo (resumen)

**Defensa en vivo** (memorizables, evento *Noches de Verano Festival 2025*): `user@zeny.es` / `User123!`, `manager@zeny.es` / `Manager123!` (FEST01), `admin@zeny.es` / `Admin123!` (backoffice).

**Todas las cuentas del seed** (13 usuarios, 4 empresas): `admin@zeny.es`, `soporte@zeny.es`, `carlos.garcia@nochesdeverano.es`, `pablo.ruiz@nochesdeverano.es`, `javier.moreno@gmail.com`, `sofia.diaz@outlook.es`, `david.hernandez@yahoo.es`, etc. — tabla completa con empresas en [`DEMO_CUENTAS_Y_COMANDOS.md`](DEMO_CUENTAS_Y_COMANDOS.md).

Las cuentas `@zeny.es` **se añaden** al seed; no eliminan las demás.

Tokens de escáner: `FEST01`, `FEST02`, `TEAT01`, `NEON01`, `WIZK01`.

## DEMO_MODE (compras sin Stripe)

- Variable `DEMO_MODE=true` en `.env` (raíz). En dev está activo salvo `DEMO_MODE=false`.
- Verificar: `GET http://localhost:4000/health` → `capabilities.demo_checkout: true`.
- `mobile-demo` usa `confirmDemoOrder` (no Stripe en la app).

Detalle operativo: [`MOBILE_DEMO_CHEATSHEET.md`](MOBILE_DEMO_CHEATSHEET.md). Guía corta: [`DEMO_CUENTAS_Y_COMANDOS.md`](DEMO_CUENTAS_Y_COMANDOS.md). Guion: [`DEMO_SCRIPT.md`](DEMO_SCRIPT.md).

## Arranque manual (sin script)

```bash
docker compose -f infrastructure/docker/docker-compose.yml up -d
bash run_in_api.sh mix ecto.migrate
bash run_in_api.sh mix seed.demo
bash run_in_api.sh mix search.reindex
bash run_in_api.sh mix phx.server
```

```bash
pnpm exec nx run web:dev
pnpm exec nx run mobile-demo:start -- --dev-client --host lan --clear
```

### Movil fisico (Windows)

- **Wi-Fi (sin cable):** `.\scripts\mobile-wifi.ps1` — actualiza `.env` y puente API en LAN.
- **USB:** `.env` con `localhost:4000` + `adb reverse tcp:4000 tcp:4000` + puente WSL.

Detalle completo: [`DEMO_CUENTAS_Y_COMANDOS.md`](DEMO_CUENTAS_Y_COMANDOS.md).

## NAS / producción

El despliegue NAS (`scripts/deploy-nas.sh`) construye solo imágenes `zeny-api` y `zeny-web`. El backoffice se sirve como rutas de la web unificada, no como contenedor aparte.
