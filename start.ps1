param(
  [ValidateSet("menu","up","down","restart","status","logs","gates")]
  [string]$Command = "menu",
  [ValidateSet("auto","native","wsl")]
  [string]$Mode = "auto"
)

$ErrorActionPreference = "Stop"
$RepoRoot = Split-Path -Parent $MyInvocation.MyCommand.Path
$LogDir = Join-Path $RepoRoot "logs"
$DockerCompose = Join-Path $RepoRoot "infrastructure/docker/docker-compose.yml"
$script:RuntimeMode = $Mode
$script:WslRepo = ""
$script:WslLogDir = ""

function Ensure-Logs {
  New-Item -ItemType Directory -Path $LogDir -Force | Out-Null
  @("startup","api","api-setup","web","mobile-demo","mobile-user","mobile-manager","docker","quality","codegen","test") | ForEach-Object {
    $file = Join-Path $LogDir "$_.log"
    if (-not (Test-Path $file)) { New-Item -ItemType File -Path $file | Out-Null }
  }
}

function Write-Log([string]$Level,[string]$Message) {
  $ts = Get-Date -Format "yyyy-MM-dd HH:mm:ss"
  $line = "[$ts] [$Level] $Message"
  Add-Content -Path (Join-Path $LogDir "startup.log") -Value $line
  $color = switch ($Level) { "INFO" {"Green"} "WARN" {"Yellow"} "ERROR" {"Red"} "STEP" {"Cyan"} default {"White"} }
  Write-Host $line -ForegroundColor $color
}

function Draw-Header {
  Clear-Host
  Write-Host "============================================================" -ForegroundColor Cyan
  Write-Host "               ZENY PowerShell Manager                      " -ForegroundColor Cyan
  Write-Host "     runtime auto + procesos + rutas + live logs            " -ForegroundColor Cyan
  Write-Host "============================================================" -ForegroundColor Cyan
  Write-Host ""
}

function Has-Wsl { try { wsl -l -q | Out-Null; return $true } catch { return $false } }
function Has-NativeMix { return [bool](Get-Command mix -ErrorAction SilentlyContinue) }
function Port-InUse([int]$Port) { return [bool](Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue) }

function Resolve-WslPaths {
  try {
    $script:WslRepo = (& wsl -e wslpath -u "$RepoRoot").Trim()
    $script:WslLogDir = (& wsl -e wslpath -u "$LogDir").Trim()
  } catch {
    $script:WslRepo = ""
    $script:WslLogDir = ""
  }
}

function Select-Mode {
  if ($script:RuntimeMode -eq "native" -or $script:RuntimeMode -eq "wsl") { return }
  if (Has-Wsl) { Resolve-WslPaths }
  if ($script:WslRepo) { $script:RuntimeMode = "wsl"; return }
  if (Has-NativeMix) { $script:RuntimeMode = "native"; return }
  throw "No hay runtime disponible (ni WSL ni Elixir nativo)."
}

function Check-Docker { docker info *> $null }
function Check-Node {
  if (-not (Get-Command node -ErrorAction SilentlyContinue)) { throw "node no encontrado" }
  if (-not (Get-Command pnpm -ErrorAction SilentlyContinue)) { throw "pnpm no encontrado" }
}

function Wait-Healthy([string]$Svc,[int]$Max=18) {
  for ($i=1; $i -le $Max; $i++) {
    $hs = (docker inspect --format "{{.State.Health.Status}}" "zeny-$Svc" 2>$null).Trim()
    if ($hs -eq "healthy") { return }
    Start-Sleep -Seconds 5
  }
}

function Start-LiveWindow([string]$Title,[string]$CommandText) {
  Start-Process powershell -ArgumentList @("-NoExit","-ExecutionPolicy","Bypass","-Command",$CommandText) -WindowStyle Normal | Out-Null
  Write-Log "INFO" "Ventana abierta: $Title"
}

function Get-PortOwnerInfo([int]$Port) {
  $conn = Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue | Select-Object -First 1
  if (-not $conn) {
    return [pscustomobject]@{ State="stopped"; Runtime="none"; Pid=0; ProcessName=""; Detail="" }
  }
  $owningPid = $conn.OwningProcess
  $proc = Get-Process -Id $owningPid -ErrorAction SilentlyContinue
  $name = if ($proc) { $proc.ProcessName } else { "unknown" }
  $runtime = "windows"
  $detail = "PID $owningPid ($name)"
  if (Has-Wsl) {
    try {
      $wslLine = (& wsl -e bash -lc "ss -ltnp '( sport = :$Port )' 2>/dev/null | sed -n '2p'").Trim()
      if ($wslLine) {
        $runtime = "wsl"
        $detail = "$detail | WSL: $wslLine"
      }
    } catch {}
  }
  return [pscustomobject]@{ State="running"; Runtime=$runtime; Pid=$owningPid; ProcessName=$name; Detail=$detail }
}

function Find-ProcessByCommandPattern([string[]]$Patterns) {
  $all = Get-CimInstance Win32_Process -ErrorAction SilentlyContinue | Where-Object { $_.CommandLine }
  foreach ($p in $all) {
    foreach ($pat in $Patterns) {
      if ($p.CommandLine -like "*$pat*") {
        return $p
      }
    }
  }
  return $null
}

function Get-AppRuntimeInfo([string]$Name,[int]$Port,[string[]]$Patterns) {
  if ($Port -gt 0) {
    $portOwner = Get-PortOwnerInfo $Port
    if ($portOwner.State -eq "running") {
      $wmi = Get-CimInstance Win32_Process -Filter "ProcessId = $($portOwner.Pid)" -ErrorAction SilentlyContinue
      return [pscustomobject]@{
        App = $Name
        Port = $Port
        State = "running"
        Runtime = $portOwner.Runtime
        Pid = $portOwner.Pid
        ProcessName = $portOwner.ProcessName
        Path = if ($wmi) { $wmi.ExecutablePath } else { "" }
        Detail = if ($wmi -and $wmi.CommandLine) { $wmi.CommandLine } else { $portOwner.Detail }
      }
    }
  }

  $proc = Find-ProcessByCommandPattern $Patterns
  if ($proc) {
    return [pscustomobject]@{
      App = $Name
      Port = if ($Port -gt 0) { $Port } else { "" }
      State = "running"
      Runtime = "windows"
      Pid = $proc.ProcessId
      ProcessName = $proc.Name
      Path = $proc.ExecutablePath
      Detail = $proc.CommandLine
    }
  }

  return [pscustomobject]@{
    App = $Name
    Port = if ($Port -gt 0) { $Port } else { "" }
    State = "stopped"
    Runtime = "none"
    Pid = ""
    ProcessName = ""
    Path = ""
    Detail = ""
  }
}

function Show-AppInfoLine([object]$Info) {
  $portLabel = if ($Info.Port) { ":$($Info.Port)" } else { "-" }
  if ($Info.State -eq "running") {
    $color = if ($Info.Runtime -eq "wsl") { "Magenta" } else { "Green" }
    Write-Host (" [+] {0,-14} {1,-6} runtime={2,-7} pid={3}" -f $Info.App, $portLabel, $Info.Runtime, $Info.Pid) -ForegroundColor $color
    if ($Info.Path) { Write-Host ("     path: {0}" -f $Info.Path) -ForegroundColor DarkGray }
  } else {
    Write-Host (" [ ] {0,-14} {1,-6} stopped" -f $Info.App, $portLabel) -ForegroundColor DarkGray
  }
}

function Show-4000Diagnostic {
  $i = Get-PortOwnerInfo 4000
  Write-Host ""
  Write-Host "Diagnostico :4000" -ForegroundColor Cyan
  Write-Host (" - estado:  {0}" -f $i.State)
  Write-Host (" - runtime: {0}" -f $i.Runtime)
  Write-Host (" - pid:     {0}" -f $i.Pid)
  Write-Host (" - proceso: {0}" -f $i.ProcessName)
  Write-Host (" - detalle: {0}" -f $i.Detail)
  Write-Host ""
}

function Docker-Up {
  Write-Log "STEP" "Arrancando Docker"
  docker compose -f "$DockerCompose" up -d *>> (Join-Path $LogDir "docker.log")
  Wait-Healthy "postgres"
  Wait-Healthy "redis"
  Wait-Healthy "meilisearch"
  Wait-Healthy "mailhog"
  Wait-Healthy "prometheus"
  Wait-Healthy "grafana"
  Wait-Healthy "jaeger"
}

function Docker-Down {
  Write-Log "STEP" "Parando Docker"
  docker compose -f "$DockerCompose" down *>> (Join-Path $LogDir "docker.log")
}

function Api-Setup {
  Write-Log "STEP" "API setup"
  if ($script:RuntimeMode -eq "wsl") {
    $b1 = "cd '{0}' && bash run_in_api.sh mix deps.get" -f $script:WslRepo
    $b2 = "cd '{0}' && bash run_in_api.sh mix deps.compile" -f $script:WslRepo
    $b3 = "cd '{0}' && bash run_in_api.sh mix ecto.setup || bash run_in_api.sh mix ecto.migrate" -f $script:WslRepo
    & wsl -e bash -lc $b1 *>> (Join-Path $LogDir "api-setup.log")
    & wsl -e bash -lc $b2 *>> (Join-Path $LogDir "api-setup.log")
    & wsl -e bash -lc $b3 *>> (Join-Path $LogDir "api-setup.log")
  } else {
    Push-Location (Join-Path $RepoRoot "apps/api")
    & mix deps.get *>> (Join-Path $LogDir "api-setup.log")
    & mix deps.compile *>> (Join-Path $LogDir "api-setup.log")
    try { & mix ecto.setup *>> (Join-Path $LogDir "api-setup.log") } catch { & mix ecto.migrate *>> (Join-Path $LogDir "api-setup.log") }
    Pop-Location
  }
}

function Api-Start {
  if (Port-InUse 4000) { Write-Log "WARN" "API ya esta en :4000"; return }
  if ($script:RuntimeMode -eq "wsl") {
    $bashCmd = "cd '{0}' && bash run_in_api.sh mix phx.server 2>&1 | tee -a '{1}/api.log'" -f $script:WslRepo, $script:WslLogDir
    $cmd = "wsl -e bash -lc `"$bashCmd`""
    Start-LiveWindow "ZENY API :4000 (WSL)" $cmd
  } else {
    $cmd = "Set-Location '$RepoRoot\apps\api'; mix phx.server 2>&1 | Tee-Object -FilePath '$LogDir\api.log'"
    Start-LiveWindow "ZENY API :4000" $cmd
  }
}

function Web-Start {
  if (Port-InUse 3000) { Write-Log "WARN" "Web ya esta en :3000"; return }
  Start-LiveWindow "ZENY Web :3000" "Set-Location '$RepoRoot'; pnpm exec nx run web:dev 2>&1 | Tee-Object -FilePath '$LogDir\web.log'"
}

function MobileDemo-Start {
  Start-LiveWindow "ZENY Mobile-Demo" "Set-Location '$RepoRoot'; pnpm exec nx run mobile-demo:start -- --dev-client --host lan 2>&1 | Tee-Object -FilePath '$LogDir\mobile-demo.log'"
}

function MobileUser-Start {
  Start-LiveWindow "ZENY Mobile-User" "Set-Location '$RepoRoot'; pnpm exec nx run mobile-user:start 2>&1 | Tee-Object -FilePath '$LogDir\mobile-user.log'"
}

function MobileManager-Start {
  Start-LiveWindow "ZENY Mobile-Manager" "Set-Location '$RepoRoot'; pnpm exec nx run mobile-manager:start 2>&1 | Tee-Object -FilePath '$LogDir\mobile-manager.log'"
}

function Full-Start {
  Check-Docker
  Check-Node
  Select-Mode
  Docker-Up
  Api-Setup
  Api-Start
  Web-Start
}

function Full-Stop {
  @("ZENY API*","ZENY Web*","ZENY Mobile*","ZENY Log*") | ForEach-Object {
    taskkill /fi "WindowTitle eq $_" /f *> $null
  }
  Docker-Down
}

function Full-Restart { Full-Stop; Full-Start }

function Show-Status {
  Draw-Header
  Write-Host ("[mode] {0}" -f $script:RuntimeMode) -ForegroundColor Cyan
  if ($script:RuntimeMode -eq "wsl") { Write-Host ("[wsl]  {0}" -f $script:WslRepo) -ForegroundColor DarkCyan }
  Write-Host ""
  Write-Host "Apps (proceso + ruta):" -ForegroundColor Cyan
  Show-AppInfoLine (Get-AppRuntimeInfo "API" 4000 @("run_in_api.sh mix phx.server","mix phx.server"))
  Show-AppInfoLine (Get-AppRuntimeInfo "Web" 3000 @("nx run web:dev"))
  Show-AppInfoLine (Get-AppRuntimeInfo "Mobile-Demo" 0 @("nx run mobile-demo:start"))
  Show-AppInfoLine (Get-AppRuntimeInfo "Mobile-User" 0 @("nx run mobile-user:start"))
  Show-AppInfoLine (Get-AppRuntimeInfo "Mobile-Manager" 0 @("nx run mobile-manager:start"))
  Write-Host ""
  Write-Host "Logs:" -ForegroundColor Cyan
  Write-Host (" - {0}" -f (Join-Path $LogDir "api.log"))
  Write-Host (" - {0}" -f (Join-Path $LogDir "web.log"))
  Write-Host (" - {0}" -f (Join-Path $LogDir "mobile-demo.log"))
  Write-Host (" - {0}" -f (Join-Path $LogDir "docker.log"))
  Write-Host ""
  Write-Host "URLs:" -ForegroundColor Cyan
  Write-Host "  API:        http://localhost:4000"
  Write-Host "  GraphiQL:   http://localhost:4000/graphiql"
  Write-Host "  Health:     http://localhost:4000/health"
  Write-Host "  Metrics:    http://localhost:4000/metrics"
  Write-Host "  Web:        http://localhost:3000"
  Write-Host "  Backoffice: http://localhost:3000/backoffice"
  Write-Host "  Demo:       .\scripts\start_demo.ps1"
  Write-Host "  Mailhog:    http://localhost:8025"
  Write-Host "  Meili:      http://localhost:7700"
  Write-Host "  Prometheus: http://localhost:9090"
  Write-Host "  Grafana:    http://localhost:3002  (admin / admin)"
  Write-Host "  Jaeger:     http://localhost:16686 (distributed tracing)"
}

function Show-LogsMenu {
  Write-Host ""
  Write-Host "[1] API live   [2] Web live   [3] Mobile-demo live"
  Write-Host "[4] Docker live [5] startup.log [0] Volver"
  $c = Read-Host "Choose"
  if ($c -eq "1") { Start-LiveWindow "ZENY Log API" "Get-Content -Path '$LogDir\api.log' -Wait" }
  if ($c -eq "2") { Start-LiveWindow "ZENY Log Web" "Get-Content -Path '$LogDir\web.log' -Wait" }
  if ($c -eq "3") { Start-LiveWindow "ZENY Log Mobile-Demo" "Get-Content -Path '$LogDir\mobile-demo.log' -Wait" }
  if ($c -eq "4") { Start-LiveWindow "ZENY Log Docker" "docker compose -f '$DockerCompose' logs -f --tail=100" }
  if ($c -eq "5") { Get-Content -Path (Join-Path $LogDir "startup.log") }
}

function Run-Gates {
  pnpm exec nx affected --target=lint *>> (Join-Path $LogDir "quality.log")
  pnpm exec nx affected --target=typecheck *>> (Join-Path $LogDir "quality.log")
  pnpm exec nx affected --target=test *>> (Join-Path $LogDir "quality.log")
}

function Run-Menu {
  while ($true) {
    Show-Status
    Write-Host ""
    Write-Host "[*] [1] Full start   [2] Full stop   [3] Restart" -ForegroundColor Cyan
    Write-Host "[*] [4] Docker up    [5] Docker down"
    Write-Host "[*] [6] API          [7] Web         [8] Mobile-Demo"
    Write-Host "[*] [9] Mobile User  [A] Mobile Manager  [T] TFG demo (start_demo.ps1)"
    Write-Host "[*] [M] Modo (auto/native/wsl)   [D] Diagnostico :4000"
    Write-Host "[*] [L] Logs         [G] Gates       [R] Refresh       [Q] Quit"
    $choice = (Read-Host "Choose").ToUpperInvariant()
    switch ($choice) {
      "1" { Full-Start }
      "2" { Full-Stop }
      "3" { Full-Restart }
      "4" { Docker-Up }
      "5" { Docker-Down }
      "6" { Api-Start }
      "7" { Web-Start }
      "8" { MobileDemo-Start }
      "9" { MobileUser-Start }
      "A" { MobileManager-Start }
      "T" { & (Join-Path $RepoRoot "scripts\start_demo.ps1") }
      "M" {
        $m = (Read-Host "Mode [auto/native/wsl]").ToLowerInvariant()
        if ($m -in @("auto","native","wsl")) {
          $script:RuntimeMode = $m
          if ($script:RuntimeMode -eq "auto") { Select-Mode }
          if ($script:RuntimeMode -eq "wsl") { Resolve-WslPaths }
          Write-Log "INFO" ("Modo cambiado: {0}" -f $script:RuntimeMode)
        }
      }
      "D" { Show-4000Diagnostic; Pause }
      "L" { Show-LogsMenu }
      "G" { Run-Gates }
      "R" { continue }
      "Q" { exit 0 }
      default { Write-Host "Opcion no valida." -ForegroundColor Yellow; Start-Sleep -Milliseconds 600 }
    }
  }
}

Ensure-Logs
Select-Mode
if ($script:RuntimeMode -eq "wsl") { Resolve-WslPaths }

switch ($Command) {
  "up" { Full-Start; break }
  "down" { Full-Stop; break }
  "restart" { Full-Restart; break }
  "status" { Show-Status; break }
  "logs" { Show-LogsMenu; break }
  "gates" { Run-Gates; break }
  default { Run-Menu }
}
