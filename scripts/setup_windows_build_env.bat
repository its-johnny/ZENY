@echo off

set "SCRIPT_DIR=%~dp0"
for %%I in ("%SCRIPT_DIR%..") do set "REPO_ROOT=%%~fI"
set "ENV_FILE=%REPO_ROOT%\.env.local"

if not defined VCVARSALL for /f "tokens=1,* delims==" %%A in ('findstr /b /i "VCVARSALL=" "%ENV_FILE%" 2^>nul') do set "VCVARSALL=%%B"
if not defined ERLANG_HOME for /f "tokens=1,* delims==" %%A in ('findstr /b /i "ERLANG_HOME=" "%ENV_FILE%" 2^>nul') do set "ERLANG_HOME=%%B"
if not defined ELIXIR_HOME for /f "tokens=1,* delims==" %%A in ('findstr /b /i "ELIXIR_HOME=" "%ENV_FILE%" 2^>nul') do set "ELIXIR_HOME=%%B"
if not defined ZENY_TEMP_DIR for /f "tokens=1,* delims==" %%A in ('findstr /b /i "ZENY_TEMP_DIR=" "%ENV_FILE%" 2^>nul') do set "ZENY_TEMP_DIR=%%B"

if not defined VCVARSALL (
    set "VSWHERE="
    if exist "%ProgramFiles(x86)%\Microsoft Visual Studio\Installer\vswhere.exe" set "VSWHERE=%ProgramFiles(x86)%\Microsoft Visual Studio\Installer\vswhere.exe"
    if not defined VSWHERE if exist "C:\Program Files (x86)\Microsoft Visual Studio\Installer\vswhere.exe" set "VSWHERE=C:\Program Files (x86)\Microsoft Visual Studio\Installer\vswhere.exe"
    if exist "%VSWHERE%" (
        for /f "delims=" %%I in ('"%VSWHERE%" -latest -products * -requires Microsoft.VisualStudio.Component.VC.Tools.x86.x64 -property installationPath 2^>nul') do (
            if not defined VCVARSALL if exist "%%~I\VC\Auxiliary\Build\vcvarsall.bat" set "VCVARSALL=%%~I\VC\Auxiliary\Build\vcvarsall.bat"
        )
    )
)

if not defined VCVARSALL (
    for %%I in (
        "%ProgramFiles%\Microsoft Visual Studio\18\Community\VC\Auxiliary\Build\vcvarsall.bat"
        "%ProgramFiles%\Microsoft Visual Studio\18\Professional\VC\Auxiliary\Build\vcvarsall.bat"
        "%ProgramFiles%\Microsoft Visual Studio\18\BuildTools\VC\Auxiliary\Build\vcvarsall.bat"
        "%ProgramFiles%\Microsoft Visual Studio\17\Community\VC\Auxiliary\Build\vcvarsall.bat"
        "%ProgramFiles%\Microsoft Visual Studio\17\Professional\VC\Auxiliary\Build\vcvarsall.bat"
        "%ProgramFiles%\Microsoft Visual Studio\17\BuildTools\VC\Auxiliary\Build\vcvarsall.bat"
        "%ProgramFiles%\Microsoft Visual Studio\16\Community\VC\Auxiliary\Build\vcvarsall.bat"
        "%ProgramFiles%\Microsoft Visual Studio\16\Professional\VC\Auxiliary\Build\vcvarsall.bat"
        "%ProgramFiles(x86)%\Microsoft Visual Studio\16\BuildTools\VC\Auxiliary\Build\vcvarsall.bat"
        "%ProgramFiles%\Microsoft Visual Studio\2022\Community\VC\Auxiliary\Build\vcvarsall.bat"
        "%ProgramFiles%\Microsoft Visual Studio\2022\Professional\VC\Auxiliary\Build\vcvarsall.bat"
        "%ProgramFiles%\Microsoft Visual Studio\2022\BuildTools\VC\Auxiliary\Build\vcvarsall.bat"
        "%ProgramFiles%\Microsoft Visual Studio\2019\Community\VC\Auxiliary\Build\vcvarsall.bat"
        "%ProgramFiles%\Microsoft Visual Studio\2019\Professional\VC\Auxiliary\Build\vcvarsall.bat"
        "%ProgramFiles(x86)%\Microsoft Visual Studio\2019\BuildTools\VC\Auxiliary\Build\vcvarsall.bat"
    ) do (
        if not defined VCVARSALL if exist "%%~I" set "VCVARSALL=%%~I"
    )
)

if defined VCVARSALL if exist "%VCVARSALL%" call "%VCVARSALL%" amd64 >nul 2>&1
if defined VCVARSALL if exist "%VCVARSALL%" if errorlevel 1 echo   WARNING: Failed to initialize Visual Studio build environment.
if defined VCVARSALL if exist "%VCVARSALL%" if errorlevel 1 echo     %VCVARSALL%
if defined VCVARSALL if exist "%VCVARSALL%" if not errorlevel 1 echo   Visual Studio build environment ready.
if defined VCVARSALL if not exist "%VCVARSALL%" echo   WARNING: Configured VCVARSALL path does not exist.
if defined VCVARSALL if not exist "%VCVARSALL%" echo     %VCVARSALL%
if not defined VCVARSALL echo   WARNING: vcvarsall.bat not found. Native NIF compilation may fail.

if not defined ZENY_TEMP_DIR set "ZENY_TEMP_DIR=%REPO_ROOT%\tmp\mix"
if not exist "%ZENY_TEMP_DIR%" mkdir "%ZENY_TEMP_DIR%" >nul 2>&1
if exist "%ZENY_TEMP_DIR%\NUL" set "TEMP=%ZENY_TEMP_DIR%"
if exist "%ZENY_TEMP_DIR%\NUL" set "TMP=%ZENY_TEMP_DIR%"

if not defined ERLANG_HOME (
    for /f "delims=" %%I in ('reg query "HKLM\SOFTWARE\WOW6432Node\Ericsson\Erlang" 2^>nul ^| findstr /r /c:"^HKEY"') do set "ERLANG_REG_KEY=%%I"
    if defined ERLANG_REG_KEY for /f "tokens=2,*" %%A in ('reg query "%ERLANG_REG_KEY%" /ve 2^>nul ^| findstr /r /c:"REG_SZ"') do set "ERLANG_HOME=%%B"
    set "ERLANG_REG_KEY="
)

if not defined ERLANG_HOME (
    for /f "delims=" %%I in ('reg query "HKLM\SOFTWARE\Ericsson\Erlang" 2^>nul ^| findstr /r /c:"^HKEY"') do set "ERLANG_REG_KEY=%%I"
    if defined ERLANG_REG_KEY for /f "tokens=2,*" %%A in ('reg query "%ERLANG_REG_KEY%" /ve 2^>nul ^| findstr /r /c:"REG_SZ"') do set "ERLANG_HOME=%%B"
    set "ERLANG_REG_KEY="
)

if not defined ERLANG_HOME (
    for %%I in (
        "%ProgramFiles%\Erlang OTP"
        "%ProgramFiles%\Erlang OTP 28"
        "%ProgramFiles%\Erlang OTP 27"
        "%ProgramFiles%\Erlang OTP 26"
    ) do (
        if not defined ERLANG_HOME if exist "%%~I\bin\erl.exe" set "ERLANG_HOME=%%~I"
    )
)

if defined ERLANG_HOME echo ;%PATH%; | findstr /i /c:";%ERLANG_HOME%\bin;" >nul
if defined ERLANG_HOME if errorlevel 1 set "PATH=%ERLANG_HOME%\bin;%PATH%"

if not defined ELIXIR_HOME (
    for %%I in (
        "C:\ProgramData\chocolatey\lib\elixir\tools"
        "%ProgramFiles%\Elixir"
    ) do (
        if not defined ELIXIR_HOME if exist "%%~I\bin\elixir.bat" set "ELIXIR_HOME=%%~I"
    )
)

if defined ELIXIR_HOME echo ;%PATH%; | findstr /i /c:";%ELIXIR_HOME%\bin;" >nul
if defined ELIXIR_HOME if errorlevel 1 set "PATH=%ELIXIR_HOME%\bin;%PATH%"
