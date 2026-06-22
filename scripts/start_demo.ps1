# =============================================================================
# ZENY TFG Demo Startup (Windows / PowerShell)
# =============================================================================
# Starts Docker infra, Phoenix API (WSL), unified web (port 3000, includes
# /backoffice/*), and Expo mobile-demo dev server for device testing.
#
# Usage:
#   .\scripts\start_demo.ps1                 # Full demo stack
#   .\scripts\start_demo.ps1 -SkipSeed       # Skip demo seed (DB must exist)
#   .\scripts\start_demo.ps1 -SkipMigrations # Skip ecto.migrate
#   .\scripts\start_demo.ps1 -Help
# =============================================================================

param(
  [switch]$SkipMigrations,
  [switch]$SkipSeed,
  [switch]$Help
)

$ErrorActionPreference = "Stop"
$RepoRoot = Split-Path -Parent (Split-Path -Parent $MyInvocation.MyCommand.Path)
$DockerCompose = Join-Path $RepoRoot "infrastructure/docker/docker-compose.yml"
$LogDir = Join-Path $RepoRoot "logs"
$MobileDemoEnv = Join-Path $RepoRoot "apps/mobile-demo/.env"

function Write-Step([string]$Message) {
  Write-Host ""
  Write-Host ">> $Message" -ForegroundColor Cyan
}

function Write-Ok([string]$Message) {
  Write-Host "[OK] $Message" -ForegroundColor Green
}

function Write-Warn([string]$Message) {
  Write-Host "[!] $Message" -ForegroundColor Yellow
}

function Write-Err([string]$Message) {
  Write-Host "[ERR] $Message" -ForegroundColor Red
}

# Native CLIs (docker, wsl) often log progress to stderr; with $ErrorActionPreference
# Stop that becomes a terminating error unless we check $LASTEXITCODE instead.
function Invoke-Native {
  param(
    [Parameter(Mandatory)][scriptblock]$Command,
    [string]$LogFile,
    [string]$FailureMessage = "Command failed"
  )

  $previousPreference = $ErrorActionPreference
  $ErrorActionPreference = "Continue"
  try {
    $output = & $Command 2>&1
    if ($LogFile) {
      $output | Out-File -Append -FilePath $LogFile -Encoding utf8
    }
    if ($LASTEXITCODE -ne 0) {
      if ($output) { $output | Write-Host }
      throw "$FailureMessage (exit $LASTEXITCODE)"
    }
  } finally {
    $ErrorActionPreference = $previousPreference
  }
}

function Get-DockerHealthStatus([string]$ContainerName) {
  $previousPreference = $ErrorActionPreference
  $ErrorActionPreference = "Continue"
  try {
    $status = & docker inspect --format "{{.State.Health.Status}}" $ContainerName 2>$null
    if ($LASTEXITCODE -ne 0) { return "" }
    return "$status".Trim()
  } finally {
    $ErrorActionPreference = $previousPreference
  }
}

function Show-Help {
  Write-Host @'

Usage: .\scripts\start_demo.ps1 [OPTIONS]

Starts the full TFG demo environment:
  - Docker (Postgres, Redis, Meilisearch, Mailhog, observability)
  - Phoenix API on http://localhost:4000 (WSL)
  - Unified web on http://localhost:3000 (public + dashboard + /backoffice/*)
  - Expo mobile-demo dev server (scan QR on phone or use emulator)

Options:
  -SkipMigrations   Skip mix ecto.migrate
  -SkipSeed        Skip demo.exs seed and search reindex
  -Help            Show this help

Prerequisites:
  - Docker Desktop running
  - Node.js 18+, pnpm
  - WSL with Elixir for the API
  - Expo Go or dev client on your phone (same LAN as this PC)

Mobile API URL (create apps/mobile-demo/.env from .env.example):
  - iOS simulator / web:  http://localhost:4000/graphql
  - Android emulator:     http://10.0.2.2:4000/graphql
  - Physical device:      http://<LAN-IP>:4000/graphql

'@
  exit 0
}

function Show-DemoAccounts {
  Write-Host ""
  Write-Host "============================================================" -ForegroundColor Green
  Write-Host "  Cuentas y tokens de demo" -ForegroundColor Green
  Write-Host "============================================================" -ForegroundColor Green
  Write-Host ""
  Write-Host "  Web publica:     http://localhost:3000" -ForegroundColor White
  Write-Host "  Dashboard:       http://localhost:3000/dashboard" -ForegroundColor White
  Write-Host "  Backoffice:      http://localhost:3000/backoffice" -ForegroundColor White
  Write-Host "  API / GraphiQL:  http://localhost:4000/graphiql" -ForegroundColor White
  Write-Host ""
  Write-Host "  --- Demo en vivo (TFG, memorizables) ---" -ForegroundColor Cyan
  Write-Host "    Usuario:       user@zeny.es / User123!  (Noches de Verano, compra + ticket)" -ForegroundColor White
  Write-Host "    Manager:       manager@zeny.es / Manager123!  (Noches de Verano, escaner FEST01)" -ForegroundColor White
  Write-Host "    Superadmin:    admin@zeny.es / Admin123!  (backoffice)" -ForegroundColor White
  Write-Host ""
  Write-Host "  --- Todas las cuentas del seed ---" -ForegroundColor Yellow
  Write-Host "  Superadmin:      admin@zeny.es / Admin123!" -ForegroundColor White
  Write-Host "  Soporte:         soporte@zeny.es / Admin123!" -ForegroundColor White
  Write-Host "  Company admin:   carlos.garcia@nochesdeverano.es / Admin123!  (Noches de Verano)" -ForegroundColor White
  Write-Host "  Company admin:   elena.martinez@teatrolopevega.es / Admin123!  (Teatro Lope de Vega)" -ForegroundColor White
  Write-Host "  Company admin:   miguel.lopez@madridsports.es / Admin123!  (Madrid Sports Events)" -ForegroundColor White
  Write-Host "  Company admin:   lucia.fernandez@neonclub.es / Admin123!  (Neon Club Madrid)" -ForegroundColor White
  Write-Host "  Manager:         pablo.ruiz@nochesdeverano.es / Manager123!  (Noches de Verano)" -ForegroundColor White
  Write-Host "  Manager:         manager@zeny.es / Manager123!  (Noches de Verano)" -ForegroundColor White
  Write-Host "  Manager:         ana.sanchez@teatrolopevega.es / Manager123!  (Teatro Lope de Vega)" -ForegroundColor White
  Write-Host "  Usuario:         user@zeny.es / User123!" -ForegroundColor White
  Write-Host "  Usuario:         javier.moreno@gmail.com / User123!" -ForegroundColor White
  Write-Host "  Usuario:         sofia.diaz@outlook.es / User123!" -ForegroundColor White
  Write-Host "  Usuario:         david.hernandez@yahoo.es / User123!" -ForegroundColor White
  Write-Host ""
  Write-Host "  DEMO_MODE:       compra sin Stripe (GET /health -> demo_checkout)" -ForegroundColor White
  Write-Host "  Scanner tokens:  FEST01, FEST02, TEAT01, NEON01, WIZK01" -ForegroundColor White
  Write-Host "  Evento demo:     Noches de Verano Festival 2025 (FEST01 = puerta principal)" -ForegroundColor White
  Write-Host ""
  Write-Host "  Flujo movil sugerido (TFG):" -ForegroundColor Cyan
  Write-Host "    1. Login user@zeny.es -> buscar evento -> comprar -> ver ticket QR" -ForegroundColor DarkGray
  Write-Host "    2. Login manager@zeny.es -> Manager -> FEST01 -> escanear QR" -ForegroundColor DarkGray
  Write-Host "  Flujo alternativo (seed original):" -ForegroundColor DarkGray
  Write-Host "    1. javier.moreno@gmail.com -> comprar / ticket" -ForegroundColor DarkGray
  Write-Host "    2. pablo.ruiz@nochesdeverano.es -> Manager -> FEST01" -ForegroundColor DarkGray
  Write-Host "  Guia completa: docs/DEMO_CUENTAS_Y_COMANDOS.md" -ForegroundColor DarkGray
  Write-Host ""
  Write-Host "  Reset demo DB:   .\scripts\demo-reset.ps1 -Force" -ForegroundColor DarkGray
  Write-Host ""
}

function Test-PortInUse([int]$Port) {
  return [bool](Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue)
}

function Test-IsAdmin {
  $identity = [Security.Principal.WindowsIdentity]::GetCurrent()
  $principal = New-Object Security.Principal.WindowsPrincipal($identity)
  return $principal.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)
}

function Set-WslPortForwarding([string]$WslIp) {
  foreach ($port in @(4000)) {
    netsh interface portproxy delete v4tov4 listenport=$port listenaddress=127.0.0.1 2>$null | Out-Null
    netsh interface portproxy add v4tov4 listenport=$port listenaddress=127.0.0.1 connectport=$port connectaddress=$WslIp 2>$null | Out-Null
    if ($LASTEXITCODE -eq 0) {
      Write-Ok "Port forward localhost:$port -> ${WslIp}:$port"
    }
  }
}

function Wait-ServiceHealthy([string]$ServiceName, [int]$MaxAttempts = 30) {
  for ($i = 1; $i -le $MaxAttempts; $i++) {
    $status = Get-DockerHealthStatus "zeny-$ServiceName"
    if ($status -eq "healthy") {
      Write-Ok "$ServiceName is healthy"
      return
    }
    Start-Sleep -Seconds 2
  }
  Write-Warn "$ServiceName did not become healthy in time"
}

if ($Help) { Show-Help }

New-Item -ItemType Directory -Path $LogDir -Force | Out-Null

Write-Step "Checking prerequisites"
if (-not (Get-Command docker -ErrorAction SilentlyContinue)) { Write-Err "Docker not found"; exit 1 }
Invoke-Native { docker info | Out-Null } -FailureMessage "Docker is not running"
if (-not (Get-Command node -ErrorAction SilentlyContinue)) { Write-Err "Node.js not found"; exit 1 }
if (-not (Get-Command pnpm -ErrorAction SilentlyContinue)) { Write-Err "pnpm not found"; exit 1 }
$wslOk = $false
try { wsl -l -q | Out-Null; $wslOk = $true } catch {}
if (-not $wslOk) { Write-Err "WSL required for API"; exit 1 }
Write-Ok "Prerequisites OK"

$WslRepoPath = (& wsl -e wslpath -u "$RepoRoot").Trim()
Write-Ok "WSL repo: $WslRepoPath"

if (-not (Test-Path $MobileDemoEnv)) {
  Copy-Item (Join-Path $RepoRoot "apps/mobile-demo/.env.example") $MobileDemoEnv
  Write-Warn "Created apps/mobile-demo/.env from .env.example - adjust LAN IP for physical device"
}

Write-Step "Configuring WSL2 port forwarding for API :4000"
$WslIp = (& wsl hostname -I 2>$null).Trim().Split(' ')[0]
if ($WslIp -and (Test-IsAdmin)) {
  Set-WslPortForwarding -WslIp $WslIp
} elseif ($WslIp) {
  Write-Warn "Run as Administrator to auto-configure port 4000 forwarding from Windows to WSL"
  Write-Step 'Starting WSL API bridge (127.0.0.1:4000 -> WSL, no admin required)'
  if (-not (Test-PortInUse 4000)) {
    $bridgeCmd = "`$env:ZENY_WSL_API_HOST='$WslIp'; node '$RepoRoot\scripts\wsl-api-bridge.mjs'"
    Start-Process powershell -ArgumentList @("-NoExit", "-ExecutionPolicy", "Bypass", "-Command", $bridgeCmd) -WindowStyle Minimized
    Write-Ok "API bridge starting (required for adb reverse on physical Android)"
  } else {
    Write-Warn "Port 4000 already in use - bridge or portproxy may already be running"
  }
}

Write-Step "Starting Docker Compose"
Invoke-Native -LogFile (Join-Path $LogDir "docker.log") -FailureMessage "Docker Compose failed" {
  docker compose -f $DockerCompose up -d
}
Wait-ServiceHealthy "postgres"
Wait-ServiceHealthy "redis"
Wait-ServiceHealthy "meilisearch"
Wait-ServiceHealthy "mailhog"

if (-not $SkipMigrations) {
  Write-Step "Running database migrations"
  $migrateCmd = "cd '$WslRepoPath' && bash run_in_api.sh mix ecto.migrate"
  Invoke-Native -LogFile (Join-Path $LogDir "api-setup.log") -FailureMessage "Database migrations failed" {
    wsl -e bash -lc $migrateCmd
  }
  Write-Ok "Migrations finished (see logs/api-setup.log if issues)"
}

if (-not $SkipSeed) {
  Write-Step "Seeding demo data"
  $seedCmd = "cd '$WslRepoPath' && bash run_in_api.sh mix run priv/repo/seeds/demo.exs"
  Invoke-Native -LogFile (Join-Path $LogDir "api-setup.log") -FailureMessage "Demo seed failed" {
    wsl -e bash -lc $seedCmd
  }
  $reindexCmd = "cd '$WslRepoPath' && bash run_in_api.sh mix search.reindex"
  Invoke-Native -LogFile (Join-Path $LogDir "api-setup.log") -FailureMessage "Search reindex failed" {
    wsl -e bash -lc $reindexCmd
  }
  Write-Ok "Demo seed and search reindex done"
}

Write-Step "Starting Phoenix API (port 4000, WSL)"
if (Test-PortInUse 4000) {
  Write-Warn "Port 4000 in use - API may already be running"
} else {
  $apiCmd = "cd '$WslRepoPath' && bash run_in_api.sh mix phx.server 2>&1 | tee -a '$WslRepoPath/logs/api.log'"
  Start-Process powershell -ArgumentList @("-NoExit", "-ExecutionPolicy", "Bypass", "-Command", "wsl -e bash -lc `"$apiCmd`"") -WindowStyle Normal
  Write-Ok "API starting in new window"
}

Write-Step "Starting unified web app (port 3000, includes /backoffice/*)"
if (Test-PortInUse 3000) {
  Write-Warn "Port 3000 in use - web may already be running"
} else {
  $webCmd = "Set-Location '$RepoRoot'; pnpm exec nx run web:dev 2>&1 | Tee-Object -FilePath '$LogDir\web.log'"
  Start-Process powershell -ArgumentList @("-NoExit", "-ExecutionPolicy", "Bypass", "-Command", $webCmd) -WindowStyle Normal
  Write-Ok "Web starting in new window"
}

Write-Step "Starting mobile-demo Expo (dev client, LAN host)"
$mobileCmd = "Set-Location '$RepoRoot'; pnpm exec nx run mobile-demo:start -- --dev-client --host lan 2>&1 | Tee-Object -FilePath '$LogDir\mobile-demo.log'"
Start-Process powershell -ArgumentList @("-NoExit", "-ExecutionPolicy", "Bypass", "-Command", $mobileCmd) -WindowStyle Normal
Write-Ok "Expo Metro starting - scan QR with Expo Go / dev client on your phone"

Write-Host ""
Write-Host "============================================================" -ForegroundColor Cyan
Write-Host "  ZENY TFG Demo Environment" -ForegroundColor Cyan
Write-Host "============================================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "  API:          http://localhost:4000"
Write-Host "  Web:          http://localhost:3000"
Write-Host "  Backoffice:   http://localhost:3000/backoffice"
Write-Host "  Mailhog:      http://localhost:8025"
Write-Host "  Meilisearch:  http://localhost:7700"
Write-Host "  Logs:         $LogDir\api.log, web.log, mobile-demo.log"
Write-Host ""
Write-Host "  Apps compile in background. Wait ~30-60s before opening URLs." -ForegroundColor DarkGray

Show-DemoAccounts
