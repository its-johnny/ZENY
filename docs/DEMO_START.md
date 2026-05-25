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

Contraseña común de administración/demo: `Admin123!`  
Contraseña usuarios finales: `User1234!`

| Perfil | Email | Uso |
|--------|-------|-----|
| Superadmin | `admin@zeny.app` | Backoffice completo |
| Soporte | `soporte@zeny.app` | Backoffice lectura/gestión limitada |
| Admin empresa | `carlos.garcia@nochesdeverano.es` | Dashboard web |
| Manager | `pablo.ruiz@nochesdeverano.es` | Dashboard + móvil manager/scanner |
| Usuario | `javier.moreno@gmail.com` | Compra y tickets (web o `mobile-demo`) |

Tokens de escáner (activación en app): `FEST01`, `FEST02`, `TEAT01`, `NEON01`, `WIZK01`.

Detalle operativo: [`MOBILE_DEMO_CHEATSHEET.md`](MOBILE_DEMO_CHEATSHEET.md). Guion de defensa: [`DEMO_SCRIPT.md`](DEMO_SCRIPT.md).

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
pnpm exec nx run mobile-demo:start -- --dev-client --host lan
```

## NAS / producción

El despliegue NAS (`scripts/deploy-nas.sh`) construye solo imágenes `zeny-api` y `zeny-web`. El backoffice se sirve como rutas de la web unificada, no como contenedor aparte.
