@echo off
setlocal EnableDelayedExpansion

echo ============================================================
echo  ZENY - Local Development Startup
echo ============================================================
echo.

:: ── 0. Initialize Visual Studio build environment ────────────
set "VCVARSALL=C:\Program Files (x86)\Microsoft Visual Studio\2019\BuildTools\VC\Auxiliary\Build\vcvarsall.bat"
if exist "%VCVARSALL%" (
    echo [0/4] Initializing Visual Studio build environment...
    call "%VCVARSALL%" amd64 >nul 2>&1
    echo   VS build environment ready.
) else (
    echo   WARNING: vcvarsall.bat not found, bcrypt_elixir may fail to compile.
    echo   Expected: %VCVARSALL%
)
echo.

:: ── 1. Docker services ──────────────────────────────────────
echo [1/4] Starting Docker infrastructure services...

if not exist "infrastructure\docker\.env" (
    echo   .env not found, copying from .env.example...
    copy "infrastructure\docker\.env.example" "infrastructure\docker\.env" >nul
)

docker compose -f infrastructure\docker\docker-compose.yml up -d
if %ERRORLEVEL% neq 0 (
    echo   ERROR: docker compose failed. Is Docker Desktop running?
    exit /b 1
)

:: ── 2. Wait for services to be healthy ──────────────────────
echo.
echo [2/4] Waiting for services to be healthy (up to 60s)...
set /a attempts=0
:wait_loop
set /a attempts+=1
if %attempts% gtr 12 (
    echo   WARNING: Services may not be fully healthy yet. Continuing anyway.
    goto :after_wait
)
docker compose -f infrastructure\docker\docker-compose.yml ps --format "{{.Health}}" 2>nul | findstr /i "starting" >nul
if %ERRORLEVEL% equ 0 (
    echo   Still starting... (%attempts%/12)
    timeout /t 5 /nobreak >nul
    goto :wait_loop
)
:after_wait
echo   Services ready.

:: ── 3. API dependencies and database ────────────────────────
echo.
echo [3/4] Setting up API (deps + database)...

pushd apps\api

echo   Fetching Elixir dependencies...
call mix deps.get
if %ERRORLEVEL% neq 0 (
    echo   ERROR: mix deps.get failed.
    popd
    exit /b 1
)

echo   Compiling dependencies...
call mix deps.compile
if %ERRORLEVEL% neq 0 (
    echo   ERROR: mix deps.compile failed.
    popd
    exit /b 1
)

echo   Running database setup (create + migrate + seed)...
call mix ecto.setup
if %ERRORLEVEL% neq 0 (
    echo   Database may already exist, trying migrate only...
    call mix ecto.migrate
)

popd

:: ── 4. Start the API ─────────────────────────────────────────
echo.
echo [4/4] Starting Phoenix API server...
echo.
echo ============================================================
echo  Services running:
echo    API          http://localhost:4000
echo    GraphiQL     http://localhost:4000/graphiql
echo    Health       http://localhost:4000/health
echo    Metrics      http://localhost:4000/metrics
echo    Mailhog UI   http://localhost:8025
echo    Meilisearch  http://localhost:7700
echo ============================================================
echo.
echo  Press Ctrl+C to stop the API server.
echo  To stop Docker services run:
echo    docker compose -f infrastructure\docker\docker-compose.yml down
echo.

pushd apps\api
call mix phx.server
popd
