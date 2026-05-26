# ZENY Mobile Demo Cheat Sheet

Chuleta operativa para levantar, probar y desplegar la demo unificada `apps/mobile-demo`.

Arranque completo (API + web + backoffice en `:3000` + esta app): ver [`DEMO_START.md`](DEMO_START.md).

## Local Demo

Arranque completo TFG (API + web + mobile-demo + cuentas al final):

```powershell
.\scripts\start_demo.ps1
```

```bash
./scripts/start_demo.sh
```

Reset completo de demo:

```powershell
.\scripts\demo-reset.ps1 -Force
```

Arranque local (solo infra + API + web, sin Expo):

```powershell
.\scripts\start-local.ps1
```

API manual:

```bash
bash run_in_api.sh mix ecto.migrate
bash run_in_api.sh mix run priv/repo/seeds/demo.exs
bash run_in_api.sh mix search.reindex
bash run_in_api.sh mix phx.server
```

Web y backoffice:

```bash
pnpm exec nx run web:dev
```

Mobile demo:

```bash
pnpm exec nx run mobile-demo:start -- --dev-client --host lan --clear
pnpm --filter mobile-demo start -- --dev-client --host lan
```

Guia deploy solo: [`DEMO_CUENTAS_Y_COMANDOS.md`](DEMO_CUENTAS_Y_COMANDOS.md).

## URLs

- API: `http://localhost:4000`
- API health: `http://localhost:4000/health`
- GraphiQL: `http://localhost:4000/graphiql`
- Web: `http://localhost:3000`
- Backoffice: `http://localhost:3000/backoffice`
- Mailhog: `http://localhost:8025`
- Meilisearch: `http://localhost:7700`
- Jaeger: `http://localhost:16686`

Si la API no esta encendida, `apps/web` y `apps/mobile-demo` muestran un aviso global de "Backend apagado" con boton de reintento. En Android emulator usa `EXPO_PUBLIC_API_URL=http://10.0.2.2:4000/graphql`; en movil fisico usa la IP LAN del equipo.

## Mobile Host Profiles

iOS simulator / web:

```env
EXPO_PUBLIC_API_URL=http://localhost:4000/graphql
EXPO_PUBLIC_WS_URL=ws://localhost:4000
```

Android emulator:

```env
EXPO_PUBLIC_API_URL=http://10.0.2.2:4000/graphql
EXPO_PUBLIC_WS_URL=ws://10.0.2.2:4000
```

Telefono fisico en LAN (recomendado — sin cable):

```powershell
.\scripts\mobile-wifi.ps1
pnpm exec nx run mobile-demo:start -- --dev-client --host lan --clear
```

O manualmente en `apps/mobile-demo/.env`:

```env
EXPO_PUBLIC_API_URL=http://<LAN-IP>:4000/graphql
EXPO_PUBLIC_WS_URL=ws://<LAN-IP>:4000
```

Comprobar en el movil: `http://<LAN-IP>:4000/health`. Firewall: puertos **4000** y **8081** (Metro).

Android USB con ADB (`C:\platform-tools`):

```powershell
$env:Path = "C:\platform-tools;" + $env:Path
adb reverse tcp:4000 tcp:4000
adb reverse tcp:8081 tcp:8081
```

En `.env` del movil USB usa `localhost:4000` (no la IP LAN). La API en WSL requiere `scripts/wsl-api-bridge.mjs` (lo levanta `start_demo.ps1` o `mobile-wifi.ps1`).

APK debug local: `pnpm exec nx run mobile-demo:android` → `apps/mobile-demo/android/app/build/outputs/apk/debug/app-debug.apk`.

## Cuentas Demo

**En vivo (TFG):** `user@zeny.es` / `User123!`, `manager@zeny.es` / `Manager123!` (Noches de Verano, FEST01), `admin@zeny.es` / `Admin123!`

**Todas (seed):** `admin@zeny.es`, `soporte@zeny.es`, `carlos.garcia@...`, `pablo.ruiz@...`, `javier.moreno@...`, `sofia.diaz@...`, `david.hernandez@...` — ver [`DEMO_CUENTAS_Y_COMANDOS.md`](DEMO_CUENTAS_Y_COMANDOS.md).

## DEMO_MODE

- `DEMO_MODE=true` en `.env` (raíz). Comprobar `GET /health` → `demo_checkout: true`.
- Compra en móvil: mutación `confirmDemoOrder` (sin Stripe en `mobile-demo`).

Scanner tokens:

- Festival main: `FEST01`
- Festival VIP: `FEST02`
- Teatro: `TEAT01`
- NEON Club: `NEON01`
- Basketball: `WIZK01`

Scanner UX (mobile-demo): viewfinder con linea animada; QRs ajenos (URL, supermercado) → **NO ES ENTRADA ZENY**; tickets ZENY validos/invalidos con haptics. Re-seed el dia de la demo para tokens activos.

## Verificacion

```bash
pnpm exec nx run mobile-demo:test
pnpm exec nx run mobile-demo:typecheck
pnpm exec nx run mobile-demo:lint
```

No ejecutar builds finales desde el agente. Para el usuario, si necesita artefacto EAS:

```bash
pnpm --filter mobile-demo exec eas build -p android --profile development
pnpm --filter mobile-demo exec eas build -p android --profile preview
```

## Deploy Infra

NAS:

```bash
./scripts/deploy-nas.sh --dry-run
./scripts/deploy-nas.sh --backup-first
./scripts/backup-nas.sh
./scripts/restore-nas.sh --list
```

EC2 demo:

```bash
cd infrastructure/terraform/environments/ec2-demo
terraform init
terraform plan -out=plan.tfplan
terraform apply plan.tfplan
./deploy.sh
./deploy.sh --migrate
./deploy.sh --logs
```

Documentacion TFG:

```bash
pnpm run docs:pdf
```
