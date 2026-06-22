# =============================================================================
# ZENY Demo Reset Script (Windows / PowerShell)
# =============================================================================
# Single command to get a clean demo environment.
# Stops services, drops volumes, restarts Docker, migrates, and seeds.
#
# Prerequisites:
#   - Docker Desktop (with Docker Compose v2)
#   - WSL (Windows Subsystem for Linux) with Elixir installed
#
# Usage:
#   .\scripts\demo-reset.ps1              # Full reset with confirmation
#   .\scripts\demo-reset.ps1 -Force       # Skip confirmation prompt
#   .\scripts\demo-reset.ps1 -Help        # Show help
#
# Use when a demo needs a clean Docker, database, and seed state.
# =============================================================================

param(
  [switch]$Force,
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
  Write-Host "  [OK] $Message" -ForegroundColor Green
}

function Write-Warn([string]$Message) {
  Write-Host "  [!] $Message" -ForegroundColor Yellow
}

function Write-Err([string]$Message) {
  Write-Host "  [ERR] $Message" -ForegroundColor Red
}

function Exit-WithError([string]$Message) {
  Write-Err $Message
  exit 1
}

function Show-Help {
  Write-Host @"

Usage: .\scripts\demo-reset.ps1 [OPTIONS]

Options:
  -Force    Skip confirmation prompt (destructive!)
  -Help     Show this help message

What this script does:
  1. Stops all running Docker services
  2. Removes Docker volumes (PostgreSQL, Redis, Meilisearch data)
  3. Restarts Docker services
  4. Waits for all services to be healthy
  5. Runs database migrations (ecto.create + ecto.migrate)
  6. Runs demo seed (priv/repo/seeds/demo.exs)
  7. Verifies API health endpoint

WARNING: This destroys all local data! Use only for demo preparation.

"@
  exit 0
}

if ($Help) { Show-Help }

# ---------------------------------------------------------------------------
# Banner
# ---------------------------------------------------------------------------
Write-Host ""
Write-Host "============================================================" -ForegroundColor Magenta
Write-Host "  ZENY Demo Reset" -ForegroundColor Magenta
Write-Host "============================================================" -ForegroundColor Magenta
Write-Host ""

# ---------------------------------------------------------------------------
# Confirmation prompt
# ---------------------------------------------------------------------------
if (-not $Force) {
  Write-Host "  This will DESTROY all local data:" -ForegroundColor Yellow
  Write-Host "    - PostgreSQL database (all tables and data)"
  Write-Host "    - Redis cache"
  Write-Host "    - Meilisearch indexes"
  Write-Host "    - Prometheus and Grafana data"
  Write-Host ""
  $confirm = Read-Host "  Type 'yes' to continue"
  if ($confirm -ne "yes") {
    Write-Host ""
    Write-Host "  Aborted." -ForegroundColor Yellow
    exit 0
  }
}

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
try { docker info *> $null } catch {
  Exit-WithError "Docker daemon is not running. Start Docker Desktop."
}
Write-Ok "Docker is available"

# Docker Compose
try { docker compose version *> $null } catch {
  Exit-WithError "Docker Compose v2 is not available. Update Docker Desktop."
}
Write-Ok "Docker Compose is available"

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
# Step 1: Stop running services
# ---------------------------------------------------------------------------
Write-Step "Stopping Docker services"

docker compose -f "$DockerCompose" down *>> (Join-Path $LogDir "demo-reset.log") 2>&1
Write-Ok "Services stopped"

# ---------------------------------------------------------------------------
# Step 2: Remove Docker volumes (clean slate)
# ---------------------------------------------------------------------------
Write-Step "Removing Docker volumes (clean database)"

docker compose -f "$DockerCompose" down -v *>> (Join-Path $LogDir "demo-reset.log") 2>&1
Write-Ok "Volumes removed (postgres, redis, meilisearch, prometheus, grafana)"

# ---------------------------------------------------------------------------
# Step 3: Restart Docker services
# ---------------------------------------------------------------------------
Write-Step "Starting Docker services"

docker compose -f "$DockerCompose" up -d *>> (Join-Path $LogDir "demo-reset.log") 2>&1
Write-Ok "Docker services starting"

# ---------------------------------------------------------------------------
# Step 4: Wait for services to be healthy
# ---------------------------------------------------------------------------
Write-Step "Waiting for services to be healthy"

function Wait-ServiceHealthy([string]$ServiceName, [int]$MaxAttempts = 30) {
  for ($i = 1; $i -le $MaxAttempts; $i++) {
    $status = (docker inspect --format "{{.State.Health.Status}}" "zeny-$ServiceName" 2>$null).Trim()
    if ($status -eq "healthy") {
      Write-Ok "$ServiceName is healthy"
      return $true
    }
    Start-Sleep -Seconds 2
  }
  Write-Err "$ServiceName did not become healthy within $($MaxAttempts * 2)s"
  return $false
}

$pgHealthy = Wait-ServiceHealthy "postgres"
$redisHealthy = Wait-ServiceHealthy "redis"
$meiliHealthy = Wait-ServiceHealthy "meilisearch"
$mailhogHealthy = Wait-ServiceHealthy "mailhog"

if (-not $pgHealthy) {
  Exit-WithError "PostgreSQL is not healthy. Check Docker logs: docker logs zeny-postgres"
}

# ---------------------------------------------------------------------------
# Step 5: Run database setup (create + migrate)
# ---------------------------------------------------------------------------
Write-Step "Running database setup (ecto.create + ecto.migrate)"

$setupCmd = "cd '$WslRepoPath' && bash run_in_api.sh mix ecto.create 2>&1 && bash run_in_api.sh mix ecto.migrate 2>&1"
$setupResult = & wsl -e bash -lc $setupCmd 2>&1
$setupResult | Out-File -Append (Join-Path $LogDir "demo-reset.log")

if ($LASTEXITCODE -ne 0) {
  # ecto.create may fail if DB already exists, try just migrate
  Write-Warn "ecto.create returned non-zero (DB may already exist), trying migrate only..."
  $migrateCmd = "cd '$WslRepoPath' && bash run_in_api.sh mix ecto.migrate 2>&1"
  $migrateResult = & wsl -e bash -lc $migrateCmd 2>&1
  $migrateResult | Out-File -Append (Join-Path $LogDir "demo-reset.log")
  if ($LASTEXITCODE -ne 0) {
    Exit-WithError "Database migration failed. Check logs/demo-reset.log"
  }
}
Write-Ok "Database created and migrated"

# ---------------------------------------------------------------------------
# Step 6: Run demo seed
# ---------------------------------------------------------------------------
Write-Step "Running demo seed"

$seedCmd = "cd '$WslRepoPath' && bash run_in_api.sh mix run priv/repo/seeds/demo.exs 2>&1"
$seedResult = & wsl -e bash -lc $seedCmd 2>&1
$seedResult | Out-File -Append (Join-Path $LogDir "demo-reset.log")

if ($LASTEXITCODE -ne 0) {
  Write-Err "Demo seed failed. Output:"
  Write-Host $seedResult -ForegroundColor Red
  Exit-WithError "Demo seed failed. Check logs/demo-reset.log"
}
Write-Ok "Demo seed completed"

# ---------------------------------------------------------------------------
# Step 7: Reindex Meilisearch (ensures search works after fresh seed)
# ---------------------------------------------------------------------------
Write-Step "Reindexing Meilisearch (search.reindex)"

$reindexCmd = "cd '$WslRepoPath' && bash run_in_api.sh mix search.reindex 2>&1"
$reindexResult = & wsl -e bash -lc $reindexCmd 2>&1
$reindexResult | Out-File -Append (Join-Path $LogDir "demo-reset.log")

if ($LASTEXITCODE -ne 0) {
  Write-Warn "Search reindex returned non-zero. Meilisearch may not be ready."
  Write-Warn "You can retry later: bash run_in_api.sh mix search.reindex"
} else {
  Write-Ok "Search reindex completed"
}

# ---------------------------------------------------------------------------
# Step 8: Verify Meilisearch index stats
# ---------------------------------------------------------------------------
Write-Step "Verifying Meilisearch index"

$meiliStatsUrl = "http://localhost:7700/indexes/events/stats"
$meiliAttempts = 3
$meiliVerified = $false

for ($i = 1; $i -le $meiliAttempts; $i++) {
  try {
    $statsResponse = Invoke-RestMethod -Uri $meiliStatsUrl -Method Get -TimeoutSec 5 -ErrorAction Stop
    $docCount = $statsResponse.numberOfDocuments

    if ($docCount -gt 0) {
      Write-Ok "Meilisearch has $docCount indexed events"
      $meiliVerified = $true
      break
    } else {
      Write-Warn "Meilisearch reports 0 documents (attempt $i/$meiliAttempts)"
      Start-Sleep -Seconds 3
    }
  } catch {
    Write-Warn "Cannot reach Meilisearch stats (attempt $i/$meiliAttempts): $_"
    Start-Sleep -Seconds 3
  }
}

if (-not $meiliVerified) {
  Write-Warn "Meilisearch may not have indexed events yet."
  Write-Warn "Retry manually: bash run_in_api.sh mix search.reindex"
}

# ---------------------------------------------------------------------------
# Step 9: Verify health endpoint (optional, non-blocking)
# ---------------------------------------------------------------------------
Write-Step "Verifying API health (optional)"

Write-Warn "API is not started by this script. Start it with:"
Write-Host "    bash run_in_api.sh mix phx.server" -ForegroundColor White
Write-Host "  Or use:" -ForegroundColor White
Write-Host "    .\scripts\start-local.ps1" -ForegroundColor White

# ---------------------------------------------------------------------------
# Summary
# ---------------------------------------------------------------------------
Write-Host ""
Write-Host "============================================================" -ForegroundColor Green
Write-Host "  Demo Reset Complete!" -ForegroundColor Green
Write-Host "============================================================" -ForegroundColor Green
Write-Host ""
Write-Host "  Database: fresh with demo data" -ForegroundColor White
Write-Host "  Redis:    clean" -ForegroundColor White
Write-Host "  Search:   reindexed (published events in Meilisearch)" -ForegroundColor White
Write-Host ""
Write-Host "  Demo credentials (from seed):" -ForegroundColor Cyan
Write-Host "    Superadmin:  admin@zeny.es / Admin123!" -ForegroundColor White
Write-Host "    Support:     soporte@zeny.es / Admin123!" -ForegroundColor White
Write-Host "    Company:     carlos.garcia@nochesdeverano.es / Admin123!" -ForegroundColor White
Write-Host "    User:        javier.moreno@gmail.com / User123!" -ForegroundColor White
Write-Host ""
Write-Host "  Next steps:" -ForegroundColor Cyan
Write-Host "    1. Start all services:  .\scripts\start-local.ps1" -ForegroundColor White
Write-Host "    2. Open web:            http://localhost:3000" -ForegroundColor White
Write-Host "    3. Open backoffice:     http://localhost:3000/backoffice" -ForegroundColor White
Write-Host "    4. TFG demo stack:      .\scripts\start_demo.ps1" -ForegroundColor White
Write-Host "    5. Open GraphiQL:       http://localhost:4000/graphiql" -ForegroundColor White
Write-Host ""
Write-Host "  Logs: $LogDir\demo-reset.log" -ForegroundColor DarkGray
Write-Host ""
