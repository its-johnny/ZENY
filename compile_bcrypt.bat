@echo off
call "%~dp0scripts\setup_windows_build_env.bat"
if not exist "%~dp0tmp\mix" mkdir "%~dp0tmp\mix" >nul 2>&1
set "TEMP=%~dp0tmp\mix"
set "TMP=%~dp0tmp\mix"
pushd "%~dp0apps\api"
mix deps.compile bcrypt_elixir --force
popd
