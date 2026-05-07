@echo off
setlocal EnableDelayedExpansion
chcp 65001 >nul 2>&1

set "REPO_ROOT=%~dp0"
if "%REPO_ROOT:~-1%"=="\" set "REPO_ROOT=%REPO_ROOT:~0,-1%"
set "LOG_DIR=%REPO_ROOT%\logs"
set "DOCKER_COMPOSE=%REPO_ROOT%\infrastructure\docker\docker-compose.yml"

if not exist "%LOG_DIR%" mkdir "%LOG_DIR%" >nul 2>&1
for %%F in (startup api api-setup web backoffice mobile-user mobile-manager docker quality codegen test) do (
    if not exist "%LOG_DIR%\%%F.log" type nul > "%LOG_DIR%\%%F.log"
)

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

set "WSL_REPO="
set "WSL_LOG_DIR="
call :resolve_wsl_paths

goto :main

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
    echo %BOLD%%CYAN%║                Windows + WSL2 Hybrid Mode               ║%RESET%
    echo %BOLD%%CYAN%╚══════════════════════════════════════════════════════════╝%RESET%
    echo.
    goto :eof

:resolve_wsl_paths
    for /f "delims=" %%P in ('wsl -e wslpath -u "%REPO_ROOT%" 2^>nul') do set "WSL_REPO=%%P"
    if not defined WSL_REPO (
        call :log ERROR "Could not convert repo path to WSL path. Is WSL installed?"
        exit /b 1
    )
    for /f "delims=" %%P in ('wsl -e wslpath -u "%LOG_DIR%" 2^>nul') do set "WSL_LOG_DIR=%%P"
    if not defined WSL_LOG_DIR (
        call :log ERROR "Could not convert log path to WSL path."
        exit /b 1
    )
    exit /b 0

:port_in_use
    set "_PORT_USED=0"
    netstat -ano 2>nul | findstr /r /c:":%~1 " | findstr /i "LISTENING" >nul 2>&1
    if %ERRORLEVEL% equ 0 set "_PORT_USED=1"
    exit /b 0

:docker_container_running
    set "_CTR_RUNNING=0"
    set "_cs="
    for /f "tokens=*" %%S in ('docker inspect --format "{{.State.Status}}" %~1 2^>nul') do set "_cs=%%S"
    if /i "!_cs!"=="running" set "_CTR_RUNNING=1"
    exit /b 0

:check_docker
    docker info >nul 2>&1
    if %ERRORLEVEL% neq 0 (
        call :log ERROR "Docker Desktop is not running."
        exit /b 1
    )
    call :log INFO "Docker Desktop is running."
    exit /b 0

:check_node
    where node >nul 2>&1
    if %ERRORLEVEL% neq 0 ( call :log WARN "node not found." & exit /b 1 )
    where pnpm >nul 2>&1
    if %ERRORLEVEL% neq 0 ( call :log WARN "pnpm not found." & exit /b 1 )
    call :log INFO "Node.js and pnpm found."
    exit /b 0

:check_wsl_mix
    wsl -e bash -lc "command -v mix >/dev/null"
    if %ERRORLEVEL% neq 0 (
        call :log ERROR "mix not found in WSL environment."
        exit /b 1
    )
    call :log INFO "Elixir/Mix found in WSL."
    exit /b 0

:wait_healthy
    set "_svc=%~1"
    set "_max=%~2"
    if "%_max%"=="" set "_max=18"
    set /a "_att=0"
    :_wh_loop
    set /a "_att+=1"
    if %_att% gtr %_max% (
        call :log WARN "%_svc% did not become healthy in time."
        exit /b 1
    )
    set "_hs="
    for /f "tokens=*" %%S in ('docker inspect --format "{{.State.Health.Status}}" zeny-%_svc% 2^>nul') do set "_hs=%%S"
    if /i "!_hs!"=="healthy" ( call :log INFO "%_svc% is healthy." & exit /b 0 )
    echo %DIM%  Waiting for %_svc%... (%_att%/%_max%)%RESET%
    timeout /t 5 /nobreak >nul
    goto :_wh_loop

:docker_up
    call :log STEP "Starting Docker infrastructure..."
    if not exist "%REPO_ROOT%\infrastructure\docker\.env" (
        call :log WARN ".env not found — copying from .env.example"
        copy "%REPO_ROOT%\infrastructure\docker\.env.example" "%REPO_ROOT%\infrastructure\docker\.env" >nul
    )
    call :docker_container_running zeny-postgres
    if "!_CTR_RUNNING!"=="1" (
        call :log INFO "Docker containers already running — skipping."
        exit /b 0
    )
    docker compose -f "%DOCKER_COMPOSE%" up -d >> "%LOG_DIR%\docker.log" 2>&1
    if %ERRORLEVEL% neq 0 (
        call :log ERROR "docker compose up failed. Check logs\docker.log"
        exit /b 1
    )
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

:api_setup
    call :log STEP "Setting up API in WSL (deps + DB)..."
    call :check_wsl_mix
    if %ERRORLEVEL% neq 0 exit /b 1
    wsl -e bash -lc "cd '%WSL_REPO%' && bash run_in_api.sh mix deps.get" >> "%LOG_DIR%\api-setup.log" 2>&1
    if %ERRORLEVEL% neq 0 ( call :log ERROR "mix deps.get failed." & exit /b 1 )
    wsl -e bash -lc "cd '%WSL_REPO%' && bash run_in_api.sh mix deps.compile" >> "%LOG_DIR%\api-setup.log" 2>&1
    wsl -e bash -lc "cd '%WSL_REPO%' && bash run_in_api.sh mix ecto.setup" >> "%LOG_DIR%\api-setup.log" 2>&1
    if %ERRORLEVEL% neq 0 (
        call :log WARN "ecto.setup failed; trying migrate."
        wsl -e bash -lc "cd '%WSL_REPO%' && bash run_in_api.sh mix ecto.migrate" >> "%LOG_DIR%\api-setup.log" 2>&1
    )
    call :log INFO "API setup complete."
    exit /b 0

:api_start
    call :port_in_use 4000
    if "!_PORT_USED!"=="1" (
        call :log WARN "Port 4000 already in use — skipping API start."
        exit /b 0
    )
    call :check_wsl_mix
    if %ERRORLEVEL% neq 0 exit /b 1
    call :log STEP "Starting Phoenix API in WSL (live logs in new window)..."
    start "ZENY API :4000 (WSL)" powershell -NoExit -ExecutionPolicy Bypass -Command ^
        "wsl -e bash -lc ""cd '%WSL_REPO%' && bash run_in_api.sh mix phx.server 2>&1 | tee -a '%WSL_LOG_DIR%/api.log'"""
    call :log INFO "API started in WSL → http://localhost:4000"
    exit /b 0

:web_start
    call :port_in_use 3000
    if "!_PORT_USED!"=="1" ( call :log WARN "Port 3000 already in use — skipping web." & exit /b 0 )
    call :check_node
    if %ERRORLEVEL% neq 0 exit /b 1
    start "ZENY Web :3000" cmd /k ^
        "title ZENY Web :3000 && cd /d "%REPO_ROOT%" && pnpm exec nx run web:dev 2>&1 | powershell -NoProfile -Command ^"$input | Tee-Object -FilePath '%LOG_DIR%\web.log'^""
    call :log INFO "Web started → http://localhost:3000"
    exit /b 0

:backoffice_start
    call :port_in_use 3001
    if "!_PORT_USED!"=="1" ( call :log WARN "Port 3001 already in use — skipping backoffice." & exit /b 0 )
    call :check_node
    if %ERRORLEVEL% neq 0 exit /b 1
    start "ZENY Backoffice :3001" cmd /k ^
        "title ZENY Backoffice :3001 && cd /d "%REPO_ROOT%" && pnpm exec nx run backoffice:dev 2>&1 | powershell -NoProfile -Command ^"$input | Tee-Object -FilePath '%LOG_DIR%\backoffice.log'^""
    call :log INFO "Backoffice started → http://localhost:3001"
    exit /b 0

:mobile_user_start
    call :check_node
    if %ERRORLEVEL% neq 0 exit /b 1
    start "ZENY Mobile-User" cmd /k ^
        "title ZENY Mobile-User && cd /d "%REPO_ROOT%" && pnpm exec nx run mobile-user:start 2>&1 | powershell -NoProfile -Command ^"$input | Tee-Object -FilePath '%LOG_DIR%\mobile-user.log'^""
    call :log INFO "Mobile-User started."
    exit /b 0

:mobile_manager_start
    call :check_node
    if %ERRORLEVEL% neq 0 exit /b 1
    start "ZENY Mobile-Manager" cmd /k ^
        "title ZENY Mobile-Manager && cd /d "%REPO_ROOT%" && pnpm exec nx run mobile-manager:start 2>&1 | powershell -NoProfile -Command ^"$input | Tee-Object -FilePath '%LOG_DIR%\mobile-manager.log'^""
    call :log INFO "Mobile-Manager started."
    exit /b 0

:run_quality_gates
    call :log STEP "Running quality gates..."
    pnpm exec nx affected --target=lint >> "%LOG_DIR%\quality.log" 2>&1
    pnpm exec nx affected --target=typecheck >> "%LOG_DIR%\quality.log" 2>&1
    pnpm exec nx affected --target=test >> "%LOG_DIR%\quality.log" 2>&1
    call :log INFO "Quality gates done."
    exit /b 0

:run_codegen
    call :log STEP "Running codegen..."
    pnpm exec nx run api-client:codegen >> "%LOG_DIR%\codegen.log" 2>&1
    call :log INFO "Codegen done."
    exit /b 0

:db_reset
    set /p "_confirm=  %YELLOW%This will DROP and recreate DB. Type YES: %RESET%"
    if /i not "!_confirm!"=="YES" ( call :log WARN "Cancelled." & goto :eof )
    wsl -e bash -lc "cd '%WSL_REPO%' && bash run_in_api.sh mix ecto.reset" >> "%LOG_DIR%\api-setup.log" 2>&1
    call :log INFO "Database reset complete."
    goto :eof

:show_status
    echo.
    echo %BOLD%  ── Mode ───────────────────────────────────────────────────%RESET%
    echo   %CYAN%API runtime objetivo%RESET%  WSL2 ^(%WSL_REPO%^)
    echo   %CYAN%Web/Backoffice runtime%RESET% Windows native
    echo.
    echo %BOLD%  ── Docker Services ────────────────────────────────────────%RESET%
    for %%S in (postgres redis meilisearch mailhog prometheus grafana jaeger) do (
        set "_h="
        for /f "tokens=*" %%H in ('docker inspect --format "{{.State.Health.Status}}" zeny-%%S 2^>nul') do set "_h=%%H"
        if /i "!_h!"=="healthy"   echo   %GREEN%●%RESET%  zeny-%%S  !_h!
        if /i "!_h!"=="starting"  echo   %YELLOW%●%RESET%  zeny-%%S  !_h!
        if /i "!_h!"=="unhealthy" echo   %RED%●%RESET%  zeny-%%S  !_h!
        if "!_h!"==""             echo   %DIM%○%RESET%  zeny-%%S  stopped
    )
    echo.
    echo %BOLD%  ── App Ports ───────────────────────────────────────────────%RESET%
    for %%P in (4000 3000 3001) do (
        set "_lbl="
        if "%%P"=="4000" set "_lbl=API (WSL)"
        if "%%P"=="3000" set "_lbl=Web"
        if "%%P"=="3001" set "_lbl=Backoffice"
        call :port_in_use %%P
        if "!_PORT_USED!"=="1" (
            if "%%P"=="4000" (
                echo   %GREEN%●%RESET%  !_lbl! :%%P running ^(check D to diagnose owner^)
            ) else (
                echo   %GREEN%●%RESET%  !_lbl! :%%P running ^(Windows native^)
            )
        ) else (
            echo   %DIM%○%RESET%  !_lbl! :%%P stopped
        )
    )
    echo.
    echo %BOLD%  ── URLs ────────────────────────────────────────────────────%RESET%
    echo   API:        http://localhost:4000
    echo   GraphiQL:   http://localhost:4000/graphiql
    echo   Health:     http://localhost:4000/health
    echo   Metrics:    http://localhost:4000/metrics
    echo   Web:        http://localhost:3000
    echo   Backoffice: http://localhost:3001
    echo   Mailhog:    http://localhost:8025
    echo   Meili:      http://localhost:7700
    echo   Prometheus: http://localhost:9090
    echo   Grafana:    http://localhost:3002  (admin / admin)
    echo   Jaeger:     http://localhost:16686
    echo.
    echo %BOLD%  ── API Endpoints ───────────────────────────────────────────%RESET%
    echo   POST   /graphql
    echo   POST   /api/scanner/verify
    echo   POST   /webhooks/stripe ^| /redsys ^| /paypal
    echo   POST   /auth/login  ^| /auth/refresh  ^| DELETE /auth/logout
    echo.
    goto :eof

:show_logs
    echo.
    echo %BOLD%  ── Log Viewer ──────────────────────────────────────────────%RESET%
    echo   [1] API log file follow ^(from WSL tee^)
    echo   [2] Web log follow
    echo   [3] Backoffice log follow
    echo   [4] Docker all logs follow
    echo   [5] Docker postgres
    echo   [6] Docker redis
    echo   [7] Docker meilisearch
    echo   [8] startup.log
    echo   [D] Diagnose :4000 owner
    echo   [0] Back
    set /p "_lc=  Choose: "
    if "%_lc%"=="1" start "ZENY Log: API" cmd /k "powershell -NoProfile -Command ^"Get-Content -Path '%LOG_DIR%\api.log' -Wait^""
    if "%_lc%"=="2" start "ZENY Log: Web" cmd /k "powershell -NoProfile -Command ^"Get-Content -Path '%LOG_DIR%\web.log' -Wait^""
    if "%_lc%"=="3" start "ZENY Log: Backoffice" cmd /k "powershell -NoProfile -Command ^"Get-Content -Path '%LOG_DIR%\backoffice.log' -Wait^""
    if "%_lc%"=="4" start "ZENY Log: Docker" cmd /k "docker compose -f "%DOCKER_COMPOSE%" logs -f --tail=100"
    if "%_lc%"=="5" start "ZENY Log: postgres" cmd /k "docker logs -f zeny-postgres"
    if "%_lc%"=="6" start "ZENY Log: redis" cmd /k "docker logs -f zeny-redis"
    if "%_lc%"=="7" start "ZENY Log: meili" cmd /k "docker logs -f zeny-meilisearch"
    if /i "%_lc%"=="8" type "%LOG_DIR%\startup.log" | more
    if /i "%_lc%"=="D" (
        echo.
        echo Diagnosing port 4000 owner...
        netstat -ano | findstr /r /c:":4000 " | findstr /i "LISTENING"
        echo.
        echo WSL listener probe:
        wsl -e bash -lc "ss -ltnp '( sport = :4000 )' 2>/dev/null || true"
        pause
    )
    goto :eof

:open_urls
    start "" "http://localhost:4000/graphiql"
    start "" "http://localhost:3000"
    start "" "http://localhost:3001"
    start "" "http://localhost:8025"
    start "" "http://localhost:7700"
    start "" "http://localhost:3002"
    start "" "http://localhost:16686"
    goto :eof

:full_start
    call :check_docker
    if %ERRORLEVEL% neq 0 goto :menu
    call :docker_up
    call :api_setup
    call :api_start
    call :web_start
    call :backoffice_start
    call :log INFO "Full start complete."
    goto :menu

:full_stop
    call :log STEP "Stopping app windows + docker..."
    taskkill /fi "WindowTitle eq ZENY API*" /f >nul 2>&1
    taskkill /fi "WindowTitle eq ZENY Web*" /f >nul 2>&1
    taskkill /fi "WindowTitle eq ZENY Backoffice*" /f >nul 2>&1
    taskkill /fi "WindowTitle eq ZENY Mobile*" /f >nul 2>&1
    taskkill /fi "WindowTitle eq ZENY Log*" /f >nul 2>&1
    call :docker_down
    call :log INFO "Full stop complete."
    goto :menu

:full_restart
    call :full_stop
    call :full_start
    goto :menu

:main
call :header
if /i "%~1"=="up"      goto :full_start
if /i "%~1"=="down"    goto :full_stop
if /i "%~1"=="restart" goto :full_restart
if /i "%~1"=="status"  call :show_status & goto :eof
if /i "%~1"=="logs"    call :show_logs & goto :eof
if /i "%~1"=="gates"   call :run_quality_gates & goto :eof

:menu
call :show_status
echo %BOLD%  ── Actions ─────────────────────────────────────────────────────%RESET%
echo   [1] Full start  ^(Docker + API setup + Web + Backoffice^)
echo   [2] Full stop
echo   [3] Restart all
echo   [4] Start Docker only
echo   [5] Stop Docker only
echo   [6] Start API ^(WSL^)
echo   [7] Start Web
echo   [8] Start Backoffice
echo   [9] Start Mobile User
echo   [A] Start Mobile Manager
echo   [B] API setup only
echo   [C] Quality gates
echo   [D] Codegen
echo   [E] DB reset
echo   [F] Open URLs
echo   [L] Logs
echo   [R] Refresh
echo   [Q] Quit
echo.
set /p "CHOICE=  Enter choice: "
if /i "%CHOICE%"=="1" goto :full_start
if /i "%CHOICE%"=="2" goto :full_stop
if /i "%CHOICE%"=="3" goto :full_restart
if /i "%CHOICE%"=="4" call :docker_up & goto :menu
if /i "%CHOICE%"=="5" call :docker_down & goto :menu
if /i "%CHOICE%"=="6" call :api_start & goto :menu
if /i "%CHOICE%"=="7" call :web_start & goto :menu
if /i "%CHOICE%"=="8" call :backoffice_start & goto :menu
if /i "%CHOICE%"=="9" call :mobile_user_start & goto :menu
if /i "%CHOICE%"=="A" call :mobile_manager_start & goto :menu
if /i "%CHOICE%"=="B" call :api_setup & goto :menu
if /i "%CHOICE%"=="C" call :run_quality_gates & goto :menu
if /i "%CHOICE%"=="D" call :run_codegen & goto :menu
if /i "%CHOICE%"=="E" call :db_reset & goto :menu
if /i "%CHOICE%"=="F" call :open_urls & goto :menu
if /i "%CHOICE%"=="L" call :show_logs & goto :menu
if /i "%CHOICE%"=="R" goto :menu
if /i "%CHOICE%"=="Q" exit /b 0
echo %YELLOW%Unknown option.%RESET%
goto :menu
