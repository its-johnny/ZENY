@echo off
setlocal EnableDelayedExpansion
chcp 65001 >nul 2>&1

:: ============================================================
::  ZENY — Windows Native Dev Manager  (v2)
::  Requires: Docker Desktop, Elixir (native), Node.js, pnpm
::
::  Apps:  API :4000  Web :3000  (/backoffice/* on web)  Mobile-demo (Expo)
::         Mobile-User (Expo)   Mobile-Manager (Expo)
::
::  Usage:
::    start.bat              interactive menu
::    start.bat up           full start (non-interactive)
::    start.bat down         full stop
::    start.bat restart      full restart
::    start.bat status       print status and exit
::    start.bat logs         log picker and exit
::    start.bat gates        run quality gates and exit
:: ============================================================

set "REPO_ROOT=%~dp0"
if "%REPO_ROOT:~-1%"=="\" set "REPO_ROOT=%REPO_ROOT:~0,-1%"
set "LOG_DIR=%REPO_ROOT%\logs"
set "DOCKER_COMPOSE=%REPO_ROOT%\infrastructure\docker\docker-compose.yml"

:: ── Bootstrap: dirs + empty log files (so tail never errors) ─
if not exist "%LOG_DIR%" mkdir "%LOG_DIR%" >nul 2>&1
for %%F in (startup api api-setup web mobile-demo mobile-user mobile-manager docker quality codegen test) do (
    if not exist "%LOG_DIR%\%%F.log" type nul > "%LOG_DIR%\%%F.log"
)

:: ── ANSI colours (Windows 10 1511+) ──────────────────────────
set "ESC="
for /f %%a in ('echo prompt $E ^| cmd') do set "ESC=%%a"
set "RED=%ESC%[91m"
set "GREEN=%ESC%[92m"
set "YELLOW=%ESC%[93m"
set "CYAN=%ESC%[96m"
set "MAGENTA=%ESC%[95m"
set "BOLD=%ESC%[1m"
set "DIM=%ESC%[2m"
set "RESET=%ESC%[0m"

goto :main

:: ════════════════════════════════════════════════════════════
::  HELPERS
:: ════════════════════════════════════════════════════════════

:log
    set "_lvl=%~1"
    set "_msg=%~2"
    set "_ts="
    for /f "delims=" %%T in ('powershell -NoProfile -Command "Get-Date -Format 'yyyy-MM-dd HH:mm:ss'"') do set "_ts=%%T"
    if /i "%_lvl%"=="INFO"  echo %GREEN%[%_ts%] [INFO ]%RESET%  %_msg%
    if /i "%_lvl%"=="WARN"  echo %YELLOW%[%_ts%] [WARN ]%RESET%  %_msg%
    if /i "%_lvl%"=="ERROR" echo %RED%[%_ts%] [ERROR]%RESET%  %_msg%
    if /i "%_lvl%"=="STEP"  echo %CYAN%[%_ts%] [STEP ]%RESET%  %_msg%
    echo [%_ts%] [%_lvl%] %_msg% >> "%LOG_DIR%\startup.log"
    goto :eof

:header
    echo.
    echo %BOLD%%CYAN%╔══════════════════════════════════════════════════════════╗%RESET%
    echo %BOLD%%CYAN%║           ZENY  —  Local Development Manager             ║%RESET%
    echo %BOLD%%CYAN%║                  Windows Native Mode                     ║%RESET%
    echo %BOLD%%CYAN%╚══════════════════════════════════════════════════════════╝%RESET%
    echo.
    goto :eof

:: ── port_in_use <port>  →  sets _PORT_USED=0/1 ───────────────
:port_in_use
    set "_PORT_USED=0"
    netstat -ano 2>nul | findstr /r /c:":%~1 " | findstr /i "LISTENING" >nul 2>&1
    if %ERRORLEVEL% equ 0 set "_PORT_USED=1"
    exit /b 0

:: ── docker_container_running <name>  →  sets _CTR_RUNNING=0/1 ─
:docker_container_running
    set "_CTR_RUNNING=0"
    for /f "tokens=*" %%S in ('docker inspect --format "{{.State.Status}}" %~1 2^>nul') do set "_cs=%%S"
    if /i "!_cs!"=="running" set "_CTR_RUNNING=1"
    exit /b 0

:check_docker
    docker info >nul 2>&1
    if %ERRORLEVEL% neq 0 (
        call :log ERROR "Docker Desktop is not running. Please start it and retry."
        exit /b 1
    )
    call :log INFO "Docker Desktop is running."
    exit /b 0

:check_elixir
    where mix >nul 2>&1
    if %ERRORLEVEL% neq 0 (
        call :log WARN "mix not found on PATH. Elixir may not be installed natively."
        exit /b 1
    )
    call :log INFO "Elixir/Mix found on PATH."
    exit /b 0

:check_node
    where node >nul 2>&1
    if %ERRORLEVEL% neq 0 (
        call :log WARN "node not found on PATH."
        exit /b 1
    )
    where pnpm >nul 2>&1
    if %ERRORLEVEL% neq 0 (
        call :log WARN "pnpm not found. Run: npm install -g pnpm"
        exit /b 1
    )
    call :log INFO "Node.js and pnpm found."
    exit /b 0

:wait_healthy
    set "_svc=%~1"
    set "_max=%~2"
    if "%_max%"=="" set "_max=18"
    set /a "_att=0"
    :_wh_loop
    set /a "_att+=1"
    if %_att% gtr %_max% (
        call :log WARN "%_svc% did not become healthy in time — continuing anyway."
        exit /b 1
    )
    set "_hs="
    for /f "tokens=*" %%S in ('docker inspect --format "{{.State.Health.Status}}" zeny-%_svc% 2^>nul') do set "_hs=%%S"
    if /i "!_hs!"=="healthy" (
        call :log INFO "%_svc% is healthy."
        exit /b 0
    )
    echo %DIM%  Waiting for %_svc%... (%_att%/%_max%)%RESET%
    timeout /t 5 /nobreak >nul
    goto :_wh_loop

:: ════════════════════════════════════════════════════════════
::  DOCKER
:: ════════════════════════════════════════════════════════════

:docker_up
    call :log STEP "Starting Docker infrastructure..."
    if not exist "%REPO_ROOT%\infrastructure\docker\.env" (
        call :log WARN ".env not found — copying from .env.example"
        copy "%REPO_ROOT%\infrastructure\docker\.env.example" "%REPO_ROOT%\infrastructure\docker\.env" >nul
    )
    :: Skip if already running
    call :docker_container_running zeny-postgres
    if "!_CTR_RUNNING!"=="1" (
        call :log INFO "Docker containers already running — skipping."
        exit /b 0
    )
    docker compose -f "%DOCKER_COMPOSE%" up -d >> "%LOG_DIR%\docker.log" 2>&1
    if %ERRORLEVEL% neq 0 (
        call :log ERROR "docker compose up failed. Check %LOG_DIR%\docker.log"
        exit /b 1
    )
    call :log INFO "Docker services started."
    call :wait_healthy postgres
    call :wait_healthy redis
    call :wait_healthy meilisearch
    call :wait_healthy mailhog
    call :wait_healthy prometheus
    call :wait_healthy grafana
    call :wait_healthy jaeger
    exit /b 0

:docker_down
    call :log STEP "Stopping Docker infrastructure..."
    docker compose -f "%DOCKER_COMPOSE%" down >> "%LOG_DIR%\docker.log" 2>&1
    call :log INFO "Docker services stopped."
    exit /b 0

:docker_restart
    call :docker_down
    call :docker_up
    exit /b 0

:: ════════════════════════════════════════════════════════════
::  API (Elixir / Phoenix)
:: ════════════════════════════════════════════════════════════

:api_setup
    call :log STEP "Setting up Elixir API (deps + DB)..."
    call :check_elixir
    if %ERRORLEVEL% neq 0 exit /b 1
    call "%REPO_ROOT%\scripts\setup_windows_build_env.bat"
    if not exist "%REPO_ROOT%\tmp\mix" mkdir "%REPO_ROOT%\tmp\mix" >nul 2>&1
    set "TEMP=%REPO_ROOT%\tmp\mix"
    set "TMP=%REPO_ROOT%\tmp\mix"
    pushd "%REPO_ROOT%\apps\api"
    call :log INFO "mix deps.get..."
    call mix deps.get >> "%LOG_DIR%\api-setup.log" 2>&1
    if %ERRORLEVEL% neq 0 (
        call :log ERROR "mix deps.get failed. Check %LOG_DIR%\api-setup.log"
        popd & exit /b 1
    )
    call :log INFO "mix deps.compile..."
    call mix deps.compile >> "%LOG_DIR%\api-setup.log" 2>&1
    call :log INFO "mix ecto.setup..."
    call mix ecto.setup >> "%LOG_DIR%\api-setup.log" 2>&1
    if %ERRORLEVEL% neq 0 (
        call :log WARN "ecto.setup failed (DB may exist) — running migrate..."
        call mix ecto.migrate >> "%LOG_DIR%\api-setup.log" 2>&1
    )
    popd
    call :log INFO "API setup complete."
    exit /b 0

:api_start
    call :port_in_use 4000
    if "!_PORT_USED!"=="1" (
        call :log WARN "Port 4000 already bound — Phoenix may already be running. Skipping."
        exit /b 0
    )
    call :log STEP "Starting Phoenix API (new window)..."
    call :check_elixir
    if %ERRORLEVEL% neq 0 exit /b 1
    call "%REPO_ROOT%\scripts\setup_windows_build_env.bat"
    if not exist "%REPO_ROOT%\tmp\mix" mkdir "%REPO_ROOT%\tmp\mix" >nul 2>&1
    set "TEMP=%REPO_ROOT%\tmp\mix"
    set "TMP=%REPO_ROOT%\tmp\mix"
    :: Tee-Object writes to log AND keeps output visible in the window
    start "ZENY API :4000" cmd /k ^
        "title ZENY API :4000 && cd /d "%REPO_ROOT%\apps\api" && ^
         mix phx.server 2>&1 | powershell -NoProfile -Command ^"$input | Tee-Object -FilePath '%LOG_DIR%\api.log'^""
    call :log INFO "Phoenix API → http://localhost:4000"
    exit /b 0

:: ════════════════════════════════════════════════════════════
::  WEB  (Next.js :3000)
:: ════════════════════════════════════════════════════════════

:web_start
    call :port_in_use 3000
    if "!_PORT_USED!"=="1" (
        call :log WARN "Port 3000 already bound — Web may already be running. Skipping."
        exit /b 0
    )
    call :log STEP "Starting Next.js Web (new window)..."
    call :check_node
    if %ERRORLEVEL% neq 0 exit /b 1
    start "ZENY Web :3000" cmd /k ^
        "title ZENY Web :3000 && cd /d "%REPO_ROOT%" && ^
         pnpm exec nx run web:dev 2>&1 | powershell -NoProfile -Command ^"$input | Tee-Object -FilePath '%LOG_DIR%\web.log'^""
    call :log INFO "Next.js Web → http://localhost:3000"
    exit /b 0

:: ════════════════════════════════════════════════════════════
::  MOBILE-DEMO  (Expo TFG)
:: ════════════════════════════════════════════════════════════

:mobile_demo_start
    call :log STEP "Starting mobile-demo Expo (new window)..."
    call :check_node
    if %ERRORLEVEL% neq 0 exit /b 0
    start "ZENY Mobile-Demo" cmd /k ^
        "title ZENY Mobile-Demo && cd /d "%REPO_ROOT%" && ^
         pnpm exec nx run mobile-demo:start -- --dev-client --host lan 2>&1 | powershell -NoProfile -Command ^"$input | Tee-Object -FilePath '%LOG_DIR%\mobile-demo.log'^""
    call :log INFO "Expo mobile-demo started (scan QR on device)."
    exit /b 0

:: ════════════════════════════════════════════════════════════
::  MOBILE  (Expo legacy)
:: ════════════════════════════════════════════════════════════

:mobile_user_start
    call :log STEP "Starting mobile-user Expo (new window)..."
    call :check_node
    if %ERRORLEVEL% neq 0 exit /b 1
    start "ZENY Mobile-User" cmd /k ^
        "title ZENY Mobile-User && cd /d "%REPO_ROOT%" && ^
         pnpm exec nx run mobile-user:start 2>&1 | powershell -NoProfile -Command ^"$input | Tee-Object -FilePath '%LOG_DIR%\mobile-user.log'^""
    call :log INFO "Expo mobile-user started."
    exit /b 0

:mobile_manager_start
    call :log STEP "Starting mobile-manager Expo (new window)..."
    call :check_node
    if %ERRORLEVEL% neq 0 exit /b 1
    start "ZENY Mobile-Manager" cmd /k ^
        "title ZENY Mobile-Manager && cd /d "%REPO_ROOT%" && ^
         pnpm exec nx run mobile-manager:start 2>&1 | powershell -NoProfile -Command ^"$input | Tee-Object -FilePath '%LOG_DIR%\mobile-manager.log'^""
    call :log INFO "Expo mobile-manager started."
    exit /b 0

:: ════════════════════════════════════════════════════════════
::  STATUS
:: ════════════════════════════════════════════════════════════

:show_status
    echo.
    echo %BOLD%  ── Runtime Mode ────────────────────────────────────────────%RESET%
    echo   %CYAN%Script%RESET%           start.bat ^(Windows native^)
    echo   %CYAN%Alternative%RESET%      start.ps1 ^(auto/native/wsl selector^)
    echo.
    echo %BOLD%  ── Docker Services ─────────────────────────────────────%RESET%
    for %%S in (postgres redis meilisearch mailhog prometheus grafana jaeger) do (
        set "_h="
        for /f "tokens=*" %%H in ('docker inspect --format "{{.State.Health.Status}}" zeny-%%S 2^>nul') do set "_h=%%H"
        if /i "!_h!"=="healthy"   echo   %GREEN%●%RESET%  zeny-%%S  !_h!
        if /i "!_h!"=="starting"  echo   %YELLOW%●%RESET%  zeny-%%S  !_h!
        if /i "!_h!"=="unhealthy" echo   %RED%●%RESET%  zeny-%%S  !_h!
        if "!_h!"==""             echo   %DIM%○%RESET%  zeny-%%S  stopped%RESET%
    )
    echo.
    echo %BOLD%  ── App Processes ────────────────────────────────────────%RESET%
    for %%P in (4000 3000) do (
        set "_lbl="
        if "%%P"=="4000" set "_lbl=API (Phoenix)    "
        if "%%P"=="3000" set "_lbl=Web (Next.js)    "
        call :port_in_use %%P
        if "!_PORT_USED!"=="1" (
            echo   %GREEN%●%RESET%  !_lbl!  :%%P  running
        ) else (
            echo   %DIM%○%RESET%  !_lbl!  :%%P  stopped%RESET%
        )
    )
    echo.
    echo %BOLD%  ── Service URLs ─────────────────────────────────────────%RESET%
    echo   %CYAN%API%RESET%              http://localhost:4000
    echo   %CYAN%GraphiQL%RESET%         http://localhost:4000/graphiql
    echo   %CYAN%Health%RESET%           http://localhost:4000/health
    echo   %CYAN%Metrics%RESET%          http://localhost:4000/metrics
    echo   %CYAN%Web%RESET%              http://localhost:3000
    echo   %CYAN%Backoffice%RESET%       http://localhost:3000/backoffice
    echo   %CYAN%TFG demo%RESET%         .\scripts\start_demo.ps1
    echo   %CYAN%Mailhog%RESET%          http://localhost:8025
    echo   %CYAN%Meilisearch%RESET%      http://localhost:7700
    echo   %CYAN%Prometheus%RESET%       http://localhost:9090
    echo   %CYAN%Grafana%RESET%          http://localhost:3002  ^(admin / admin^)
    echo   %CYAN%Jaeger%RESET%           http://localhost:16686
    echo.
    echo %BOLD%  ── API Endpoints ────────────────────────────────────────%RESET%
    echo   %MAGENTA%GraphQL%RESET%
    echo     POST  http://localhost:4000/graphql
    echo     GET   http://localhost:4000/graphiql       (explorer)
    echo   %MAGENTA%REST%RESET%
    echo     GET   http://localhost:4000/health
    echo     GET   http://localhost:4000/metrics
    echo     POST  http://localhost:4000/api/scanner/verify
    echo     POST  http://localhost:4000/webhooks/stripe
    echo     POST  http://localhost:4000/webhooks/redsys
    echo     POST  http://localhost:4000/webhooks/paypal
    echo   %MAGENTA%Auth (REST)%RESET%
    echo     POST  http://localhost:4000/auth/login
    echo     POST  http://localhost:4000/auth/refresh
    echo     DELETE http://localhost:4000/auth/logout
    echo     POST  http://localhost:4000/auth/google
    echo     POST  http://localhost:4000/auth/apple
    echo   %MAGENTA%WebSocket%RESET%
    echo     ws://localhost:4000/socket
    echo.
    goto :eof

:: ════════════════════════════════════════════════════════════
::  LOGS
:: ════════════════════════════════════════════════════════════

:show_logs
    echo.
    echo %BOLD%  ── Log Viewer ───────────────────────────────────────────%RESET%
    echo   %CYAN%[1]%RESET%  API live log       (new window, follows output)
    echo   %CYAN%[2]%RESET%  Web live log       (new window, follows output)
    echo   %CYAN%[3]%RESET%  Backoffice live log (new window, follows output)
    echo   %CYAN%[4]%RESET%  Docker service logs (new window, all containers)
    echo   %CYAN%[5]%RESET%  Docker — postgres only
    echo   %CYAN%[6]%RESET%  Docker — redis only
    echo   %CYAN%[7]%RESET%  Docker — meilisearch only
    echo   %CYAN%[8]%RESET%  api-setup.log      (static, paged)
    echo   %CYAN%[9]%RESET%  startup.log        (static, paged)
    echo   %CYAN%[0]%RESET%  Back
    echo.
    set /p "_lc=  Choose: "
    if "%_lc%"=="1" (
        start "ZENY Log: API" cmd /k ^
            "title ZENY Log: API && powershell -NoProfile -Command ^"Get-Content -Path '%LOG_DIR%\api.log' -Wait^""
    )
    if "%_lc%"=="2" (
        start "ZENY Log: Web" cmd /k ^
            "title ZENY Log: Web && powershell -NoProfile -Command ^"Get-Content -Path '%LOG_DIR%\web.log' -Wait^""
    )
    if "%_lc%"=="3" (
        start "ZENY Log: Mobile-Demo" cmd /k ^
            "title ZENY Log: Mobile-Demo && powershell -NoProfile -Command ^"Get-Content -Path '%LOG_DIR%\mobile-demo.log' -Wait^""
    )
    if "%_lc%"=="4" (
        start "ZENY Log: Docker" cmd /k ^
            "title ZENY Log: Docker && docker compose -f "%DOCKER_COMPOSE%" logs -f --tail=100"
    )
    if "%_lc%"=="5" (
        start "ZENY Log: postgres" cmd /k ^
            "title ZENY Log: postgres && docker logs -f zeny-postgres"
    )
    if "%_lc%"=="6" (
        start "ZENY Log: redis" cmd /k ^
            "title ZENY Log: redis && docker logs -f zeny-redis"
    )
    if "%_lc%"=="7" (
        start "ZENY Log: meilisearch" cmd /k ^
            "title ZENY Log: meilisearch && docker logs -f zeny-meilisearch"
    )
    if "%_lc%"=="8" type "%LOG_DIR%\api-setup.log" | more
    if "%_lc%"=="9" type "%LOG_DIR%\startup.log" | more
    goto :eof

:: ════════════════════════════════════════════════════════════
::  QUALITY / TOOLS
:: ════════════════════════════════════════════════════════════

:run_quality_gates
    echo.
    call :log STEP "Running quality gates (lint + typecheck + test)..."
    call :check_node
    if %ERRORLEVEL% neq 0 exit /b 1
    call :log INFO "lint..."
    pnpm exec nx affected --target=lint >> "%LOG_DIR%\quality.log" 2>&1
    call :log INFO "typecheck..."
    pnpm exec nx affected --target=typecheck >> "%LOG_DIR%\quality.log" 2>&1
    call :log INFO "test..."
    pnpm exec nx affected --target=test >> "%LOG_DIR%\quality.log" 2>&1
    call :log INFO "Done. See %LOG_DIR%\quality.log"
    exit /b 0

:run_codegen
    call :log STEP "Running GraphQL codegen..."
    call :check_node
    if %ERRORLEVEL% neq 0 exit /b 1
    pnpm exec nx run api-client:codegen >> "%LOG_DIR%\codegen.log" 2>&1
    call :log INFO "Codegen complete. See %LOG_DIR%\codegen.log"
    exit /b 0

:db_reset
    echo.
    set /p "_confirm=  %YELLOW%This will DROP and recreate the database. Type YES to confirm: %RESET%"
    if /i not "!_confirm!"=="YES" (
        call :log WARN "DB reset cancelled."
        goto :eof
    )
    call :log STEP "Resetting database..."
    pushd "%REPO_ROOT%\apps\api"
    call mix ecto.reset >> "%LOG_DIR%\api-setup.log" 2>&1
    popd
    call :log INFO "Database reset complete."
    goto :eof

:open_urls
    start "" "http://localhost:4000/graphiql"
    start "" "http://localhost:3000"
    start "" "http://localhost:3000/backoffice"
    start "" "http://localhost:8025"
    start "" "http://localhost:7700"
    start "" "http://localhost:3002"
    start "" "http://localhost:16686"
    call :log INFO "Opened service URLs in browser."
    goto :eof

:: ════════════════════════════════════════════════════════════
::  MAIN ENTRY
:: ════════════════════════════════════════════════════════════

:main
call :header

:: Non-interactive CLI args
if /i "%~1"=="up"      goto :full_start
if /i "%~1"=="down"    goto :full_stop
if /i "%~1"=="restart" goto :full_restart
if /i "%~1"=="status"  call :show_status & goto :eof
if /i "%~1"=="logs"    call :show_logs & goto :eof
if /i "%~1"=="gates"   call :run_quality_gates & goto :eof

:: ── Interactive menu ─────────────────────────────────────────
:menu
call :show_status
echo %BOLD%  ── Start / Stop ─────────────────────────────────────────%RESET%
echo   %CYAN%[1]%RESET%  Full start   (Docker + API setup + Web)
echo   %CYAN%[2]%RESET%  Full stop    (close all windows + Docker)
echo   %CYAN%[3]%RESET%  Restart all
echo.
echo   %CYAN%[4]%RESET%  Start Docker only
echo   %CYAN%[5]%RESET%  Stop  Docker only
echo   %CYAN%[6]%RESET%  Restart Docker only
echo.
echo   %CYAN%[7]%RESET%  Start Phoenix API       :4000
echo   %CYAN%[8]%RESET%  Start Next.js Web       :3000
echo   %CYAN%[9]%RESET%  Start Mobile-Demo       (Expo TFG)
echo   %CYAN%[A]%RESET%  Start Mobile-User       (Expo)
echo   %CYAN%[B]%RESET%  Start Mobile-Manager    (Expo)
echo   %CYAN%[T]%RESET%  TFG demo stack          (start_demo.ps1)
echo.
echo %BOLD%  ── Tools ────────────────────────────────────────────────%RESET%
echo   %CYAN%[C]%RESET%  Run API setup           (deps + DB migrate)
echo   %CYAN%[D]%RESET%  Run quality gates       (lint + typecheck + test)
echo   %CYAN%[E]%RESET%  GraphQL codegen
echo   %CYAN%[F]%RESET%  Reset database          (DROP + recreate)
echo   %CYAN%[G]%RESET%  Open all URLs in browser
echo   %CYAN%[L]%RESET%  View / tail logs
echo   %CYAN%[R]%RESET%  Refresh status
echo   %CYAN%[Q]%RESET%  Quit
echo   %CYAN%[P]%RESET%  Open advanced PowerShell manager
echo.
set /p "CHOICE=  Enter choice: "
echo.

if /i "%CHOICE%"=="1" goto :full_start
if /i "%CHOICE%"=="2" goto :full_stop
if /i "%CHOICE%"=="3" goto :full_restart
if /i "%CHOICE%"=="4" call :docker_up & goto :menu
if /i "%CHOICE%"=="5" call :docker_down & goto :menu
if /i "%CHOICE%"=="6" call :docker_restart & goto :menu
if /i "%CHOICE%"=="7" call :api_start & goto :menu
if /i "%CHOICE%"=="8" call :web_start & goto :menu
if /i "%CHOICE%"=="9" call :mobile_demo_start & goto :menu
if /i "%CHOICE%"=="T" powershell -NoProfile -ExecutionPolicy Bypass -File "%REPO_ROOT%\scripts\start_demo.ps1" & goto :menu
if /i "%CHOICE%"=="A" call :mobile_user_start & goto :menu
if /i "%CHOICE%"=="B" call :mobile_manager_start & goto :menu
if /i "%CHOICE%"=="C" call :api_setup & goto :menu
if /i "%CHOICE%"=="D" call :run_quality_gates & goto :menu
if /i "%CHOICE%"=="E" call :run_codegen & goto :menu
if /i "%CHOICE%"=="F" call :db_reset & goto :menu
if /i "%CHOICE%"=="G" call :open_urls & goto :menu
if /i "%CHOICE%"=="L" call :show_logs & goto :menu
if /i "%CHOICE%"=="R" goto :menu
if /i "%CHOICE%"=="Q" goto :quit
if /i "%CHOICE%"=="P" (
    powershell -NoProfile -ExecutionPolicy Bypass -File "%REPO_ROOT%\start.ps1"
    goto :menu
)
echo   %YELLOW%Unknown option.%RESET%
goto :menu

:full_start
    call :log STEP "=== FULL START ==="
    call :check_docker
    if %ERRORLEVEL% neq 0 ( pause & goto :menu )
    call :docker_up
    if %ERRORLEVEL% neq 0 ( pause & goto :menu )
    call :api_setup
    call :api_start
    call :web_start
    call :log INFO "All services started."
    call :show_status
    goto :menu

:full_stop
    call :log STEP "=== FULL STOP ==="
    call :log INFO "Closing app windows..."
    taskkill /fi "WindowTitle eq ZENY API*"        /f >nul 2>&1
    taskkill /fi "WindowTitle eq ZENY Web*"        /f >nul 2>&1
    taskkill /fi "WindowTitle eq ZENY Mobile*"     /f >nul 2>&1
    taskkill /fi "WindowTitle eq ZENY Log*"        /f >nul 2>&1
    call :docker_down
    call :log INFO "All services stopped."
    goto :menu

:full_restart
    call :full_stop
    call :full_start
    goto :menu

:quit
    call :log INFO "Goodbye."
    echo.
    exit /b 0
