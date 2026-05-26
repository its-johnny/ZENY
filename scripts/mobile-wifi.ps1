# =============================================================================
# ZENY mobile-demo - Wi-Fi setup (physical Android, no USB cable)
# =============================================================================
# Same Wi-Fi as the PC. Exposes API on LAN via wsl-api-bridge (0.0.0.0:4000).
#
# Usage:
#   .\scripts\mobile-wifi.ps1
#   .\scripts\mobile-wifi.ps1 -LanIp 192.168.1.137
# =============================================================================

param(
  [string]$LanIp = "",
  [switch]$SkipEnvUpdate
)

$ErrorActionPreference = "Stop"
$RepoRoot = Split-Path -Parent (Split-Path -Parent $MyInvocation.MyCommand.Path)
$MobileEnv = Join-Path $RepoRoot "apps\mobile-demo\.env"

function Get-LanIpAddress {
  if ($LanIp) { return $LanIp.Trim() }

  $candidates = @()
  try {
    $candidates = Get-NetIPAddress -AddressFamily IPv4 -ErrorAction SilentlyContinue |
      Where-Object {
        $_.IPAddress -match '^192\.168\.\d+\.\d+$' -and
        $_.InterfaceAlias -notmatch 'WSL|VirtualBox|VMware|Hyper-V|vEthernet'
      } |
      Sort-Object -Property InterfaceMetric
  } catch {
    $candidates = @()
  }

  if ($candidates -and $candidates.Count -gt 0) {
    return $candidates[0].IPAddress
  }

  $fallback = (Get-NetIPConfiguration -ErrorAction SilentlyContinue |
    Where-Object { $_.IPv4DefaultGateway -ne $null -and $_.IPv4Address.IPAddress -match '^192\.168\.' } |
    Select-Object -First 1).IPv4Address.IPAddress

  if ($fallback) { return $fallback }

  throw "No LAN IP found. Pass -LanIp explicitly (e.g. 192.168.1.137)."
}

$ip = Get-LanIpAddress
Write-Host ""
Write-Host "ZENY mobile Wi-Fi setup" -ForegroundColor Cyan
Write-Host "  LAN IP: $ip" -ForegroundColor White
Write-Host ""

if (-not $SkipEnvUpdate) {
  $wifiComment = "# Wi-Fi demo: phone and PC on same network. Re-run scripts/mobile-wifi.ps1 if IP changes."
  $envContent = @(
    "EXPO_PUBLIC_API_URL=http://${ip}:4000/graphql"
    "EXPO_PUBLIC_WS_URL=ws://${ip}:4000"
    "EXPO_PUBLIC_SCANNER_CACHE_MASTER_KEY=zeny-dev-cache-master-key-only-not-for-prod"
    ""
    $wifiComment
  ) -join "`n"
  Set-Content -Path $MobileEnv -Value $envContent -NoNewline -Encoding utf8
  Write-Host "[OK] Updated apps/mobile-demo/.env" -ForegroundColor Green
}

$wslIp = (wsl -e hostname -I 2>$null).Trim().Split(' ')[0]
if (-not $wslIp) {
  throw "WSL not available. API bridge needs WSL IP."
}

$bridgeRunning = $false
try {
  $listeners = Get-NetTCPConnection -LocalPort 4000 -State Listen -ErrorAction SilentlyContinue
  $bridgeRunning = $listeners | Where-Object { $_.LocalAddress -eq '0.0.0.0' -or $_.LocalAddress -eq $ip }
} catch {
  $bridgeRunning = $false
}

if (-not $bridgeRunning) {
  Write-Host "[..] Starting API bridge on 0.0.0.0:4000 -> WSL $wslIp" -ForegroundColor Yellow
  $bridgeCmd = "`$env:ZENY_BRIDGE_HOST='0.0.0.0'; `$env:ZENY_WSL_API_HOST='$wslIp'; node '$RepoRoot\scripts\wsl-api-bridge.mjs'"
  Start-Process powershell -ArgumentList @("-NoExit", "-ExecutionPolicy", "Bypass", "-Command", $bridgeCmd) -WindowStyle Minimized
  Start-Sleep -Seconds 2
  Write-Host "[OK] API bridge started (LAN + localhost)" -ForegroundColor Green
} else {
  Write-Host "[OK] Port 4000 already listening on LAN" -ForegroundColor Green
}

Write-Host ""
Write-Host "Next steps:" -ForegroundColor Cyan
Write-Host "  1. Allow port 4000 in Windows Firewall if the phone cannot connect (Private network)."
Write-Host "  2. Restart Metro with cache clear:"
Write-Host "     pnpm exec nx run mobile-demo:start -- --dev-client --host lan --clear"
Write-Host "  3. Phone on same Wi-Fi. Open dev client (no USB / adb reverse needed)."
Write-Host "  4. Test from phone browser: http://${ip}:4000/health"
Write-Host ""
Write-Host "  API GraphQL: http://${ip}:4000/graphql" -ForegroundColor White
Write-Host ""
