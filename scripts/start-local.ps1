# =============================================================================
# ZENY Local Development Startup Script (Windows / PowerShell)
# =============================================================================
# Single command to start all services for local development.
#
# Prerequisites:
#   - Docker Desktop (with Docker Compose v2)
#   - Node.js 18+
#   - pnpm
#   - WSL (Windows Subsystem for Linux) with Elixir installed
#
# Usage:
#   .\scripts\start-local.ps1                    # Start everything
#   .\scripts\start-local.ps1 -SkipMigrations    # Skip DB migrations
#   .\scripts\start-local.ps1 -Help              # Show help
# =============================================================================

param(
  [switch]$SkipMigrations,
  [switch]$Help
)

$ErrorActionPreference = "Stop"
$RepoRoot = Split-Path -Parent (Split-Path -Parent $MyInvocation.MyCommand.Path)
$DockerCompose = Join-Path $RepoRoot "infrastructure/docker/docker-compose.yml"
$LogDir = Join-Path $RepoRoot "logs"

# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------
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

function Exit-WithError([string]$Message) {
  Write-Err $Message
  exit 1
}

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

Usage: .\scripts\start-local.ps1 [OPTIONS]

Options:
  -SkipMigrations   Skip database migrations
  -Help             Show this help message

Prerequisites:
  - Docker Desktop (with Docker Compose v2)
  - Node.js 18+
  - pnpm
  - WSL (Windows Subsystem for Linux) with Elixir installed

Notes:
  - The Elixir API runs inside WSL via run_in_api.sh
  - Never run 'mix' directly from PowerShell
  - Frontend apps run natively on Windows

'@
  exit 0
}

if ($Help) { Show-Help }

# ---------------------------------------------------------------------------
# Prepare directories
# ---------------------------------------------------------------------------
New-Item -ItemType Directory -Path $LogDir -Force | Out-Null

# ---------------------------------------------------------------------------
# Prerequisite checks
# ---------------------------------------------------------------------------
Write-Step "Checking prerequisites"

# Docker
if (-not (Get-Command docker -ErrorAction SilentlyContinue)) {
  Exit-WithError "Docker is not installed. Install Docker Desktop from https://www.docker.com/products/docker-desktop/"
}
try {
  Invoke-Native { docker info | Out-Null } -FailureMessage "Docker daemon is not running"
} catch {
  Exit-WithError "Docker daemon is not running. Start Docker Desktop."
}
Write-Ok "Docker is available"

# Docker Compose
try {
  Invoke-Native { docker compose version | Out-Null } -FailureMessage "Docker Compose v2 is not available"
} catch {
  Exit-WithError "Docker Compose v2 is not available. Update Docker Desktop."
}
Write-Ok "Docker Compose is available"

# Node.js
if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
  Exit-WithError "Node.js is not installed. Install from https://nodejs.org/"
}
$nodeVersion = (node --version) -replace 'v', '' -split '\.' | Select-Object -First 1
if ([int]$nodeVersion -lt 18) {
  Exit-WithError "Node.js 18+ required (found v$nodeVersion). Update Node.js."
}
Write-Ok "Node.js $(node --version) is available"

# pnpm
if (-not (Get-Command pnpm -ErrorAction SilentlyContinue)) {
  Exit-WithError "pnpm is not installed. Install with: npm install -g pnpm"
}
Write-Ok "pnpm $(pnpm --version) is available"

# WSL
$hasWsl = $false
try {
  $wslOutput = wsl -l -q 2>$null
  if ($LASTEXITCODE -eq 0) { $hasWsl = $true }
} catch {}
if (-not $hasWsl) {
  Exit-WithError "WSL is not available. Install WSL: wsl --install"
}
Write-Ok "WSL is available"

# Resolve WSL path for the repo
$WslRepoPath = ""
try {
  $WslRepoPath = (& wsl -e wslpath -u "$RepoRoot").Trim()
} catch {
  Exit-WithError "Cannot resolve WSL path for repo. Ensure WSL is properly configured."
}
Write-Ok "WSL repo path: $WslRepoPath"

# ---------------------------------------------------------------------------
# WSL2 Port Forwarding (requires Administrator)
# ---------------------------------------------------------------------------
Write-Step "Configuring WSL2 port forwarding"

function Test-IsAdmin {
  $identity = [Security.Principal.WindowsIdentity]::GetCurrent()
  $principal = New-Object Security.Principal.WindowsPrincipal($identity)
  return $principal.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)
}

function Set-WslPortForwarding {
  param(
    [string]$WslIp,
    [int[]]$Ports = @(4000)
  )

  foreach ($port in $Ports) {
    try {
      # Remove existing rule (ignore errors if none exists)
      netsh interface portproxy delete v4tov4 listenport=$port listenaddress=127.0.0.1 2>$null | Out-Null
      # Add new forwarding rule
      netsh interface portproxy add v4tov4 listenport=$port listenaddress=127.0.0.1 connectport=$port connectaddress=$WslIp 2>$null | Out-Null
      if ($LASTEXITCODE -eq 0) {
        Write-Ok "Port forwarding: localhost:$port -> ${WslIp}:$port"
      } else {
        Write-Warn "Failed to set port forwarding for port $port"
      }
    } catch {
      Write-Warn "Port forwarding failed for port ${port}: $_"
    }
  }
}

# Detect WSL2 IP address
$WslIp = $null
try {
  $WslIp = (& wsl hostname -I 2>$null).Trim().Split(' ')[0]
} catch {}

if (-not $WslIp) {
  Write-Warn "Could not detect WSL2 IP address. Port forwarding skipped."
} elseif (Test-IsAdmin) {
  Set-WslPortForwarding -WslIp $WslIp -Ports @(4000)
} else {
  Write-Warn "Not running as Administrator - cannot configure port forwarding automatically."
  Write-Host "  To fix manually, run this in an elevated PowerShell:" -ForegroundColor Yellow
  Write-Host "    netsh interface portproxy add v4tov4 listenport=4000 listenaddress=127.0.0.1 connectport=4000 connectaddress=$WslIp" -ForegroundColor Gray
  Write-Host ""
}

# ---------------------------------------------------------------------------
# Start Docker Compose services
# ---------------------------------------------------------------------------
Write-Step "Starting Docker Compose services"

Invoke-Native -LogFile (Join-Path $LogDir "docker.log") -FailureMessage "Docker Compose failed" {
  docker compose -f $DockerCompose up -d
}
Write-Ok "Docker Compose services starting"

# ---------------------------------------------------------------------------
# Wait for services to be healthy
# ---------------------------------------------------------------------------
Write-Step "Waiting for services to be healthy"

function Wait-ServiceHealthy([string]$ServiceName, [int]$MaxAttempts = 30) {
  for ($i = 1; $i -le $MaxAttempts; $i++) {
    $status = Get-DockerHealthStatus "zeny-$ServiceName"
    if ($status -eq "healthy") {
      Write-Ok "$ServiceName is healthy"
      return
    }
    Start-Sleep -Seconds 2
  }
  Write-Warn "$ServiceName did not become healthy within $($MaxAttempts * 2)s"
}

Wait-ServiceHealthy "postgres"
Wait-ServiceHealthy "redis"
Wait-ServiceHealthy "meilisearch"
Wait-ServiceHealthy "mailhog"

# ---------------------------------------------------------------------------
# Run database migrations (via WSL)
# ---------------------------------------------------------------------------
if (-not $SkipMigrations) {
  Write-Step "Running database migrations (via WSL)"
  $migrateCmd = "cd '$WslRepoPath' && bash run_in_api.sh mix ecto.migrate"
  $migrateResult = & wsl -e bash -lc $migrateCmd 2>&1
  if ($LASTEXITCODE -eq 0) {
    Write-Ok "Migrations completed"
  } else {
    Write-Warn "Migrations returned non-zero (database may already be up to date)"
    $migrateResult | Out-File -Append (Join-Path $LogDir "api-setup.log")
  }
} else {
  Write-Ok "Skipping migrations (-SkipMigrations)"
}

# ---------------------------------------------------------------------------
# Helper: check if port is in use
# ---------------------------------------------------------------------------
function Test-PortInUse([int]$Port) {
  return [bool](Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue)
}

# ---------------------------------------------------------------------------
# Start Phoenix API (via WSL, port 4000)
# ---------------------------------------------------------------------------
Write-Step "Starting Phoenix API (port 4000)"

if (Test-PortInUse 4000) {
  Write-Warn "Port 4000 already in use - API may already be running"
} else {
  $apiCmd = "cd '$WslRepoPath' && bash run_in_api.sh mix phx.server 2>&1 | tee -a '$WslRepoPath/logs/api.log'"
  $pwshCmd = "wsl -e bash -lc `"$apiCmd`""
  Start-Process powershell -ArgumentList @("-NoExit", "-ExecutionPolicy", "Bypass", "-Command", $pwshCmd) -WindowStyle Normal
  Write-Ok "API starting in new window (WSL)"
}

# ---------------------------------------------------------------------------
# Start Web app (Next.js, port 3000)
# ---------------------------------------------------------------------------
Write-Step "Starting Web app (port 3000)"

if (Test-PortInUse 3000) {
  Write-Warn "Port 3000 already in use - Web app may already be running"
} else {
  $webCmd = "Set-Location '$RepoRoot'; pnpm exec nx run web:dev 2>&1 | Tee-Object -FilePath '$LogDir\web.log'"
  Start-Process powershell -ArgumentList @("-NoExit", "-ExecutionPolicy", "Bypass", "-Command", $webCmd) -WindowStyle Normal
  Write-Ok "Web app starting in new window"
}

# ---------------------------------------------------------------------------
# Summary
# ---------------------------------------------------------------------------
Write-Host ""
Write-Host "============================================================" -ForegroundColor Cyan
Write-Host "  ZENY Local Development Environment" -ForegroundColor Cyan
Write-Host "============================================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "  Services:" -ForegroundColor White
Write-Host "    API (Phoenix):    http://localhost:4000"
Write-Host "    GraphiQL:         http://localhost:4000/graphiql"
Write-Host "    Web:              http://localhost:3000"
Write-Host "    Backoffice:       http://localhost:3000/backoffice"
Write-Host ""
Write-Host "  Infrastructure:" -ForegroundColor White
Write-Host "    PostgreSQL:       localhost:5432"
Write-Host "    Redis:            localhost:6379"
Write-Host "    Meilisearch:      http://localhost:7700"
Write-Host "    Mailhog UI:       http://localhost:8025"
Write-Host "    Prometheus:       http://localhost:9090"
Write-Host "    Grafana:          http://localhost:3002  (admin/admin)"
Write-Host "    Jaeger:           http://localhost:16686"
Write-Host ""
Write-Host "  Logs:" -ForegroundColor White
Write-Host "    API:              $LogDir\api.log"
Write-Host "    Web:              $LogDir\web.log"
Write-Host "    Docker:           $LogDir\docker.log"
Write-Host ""
Write-Host "  TFG demo (API + web + mobile-demo):" -ForegroundColor White
Write-Host "    .\scripts\start_demo.ps1"
Write-Host ""
Write-Host "  Stop all:" -ForegroundColor White
Write-Host "    .\start.ps1 -Command down"
Write-Host ""
Write-Host "  All services launched. Apps may take a few seconds to compile." -ForegroundColor Green
Write-Host ""
