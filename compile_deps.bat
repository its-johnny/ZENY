@echo off
call "C:\Program Files (x86)\Microsoft Visual Studio\2019\BuildTools\VC\Auxiliary\Build\vcvarsall.bat" x64
set PATH=C:\Program Files\Elixir\bin;C:\Program Files\Erlang OTP 27\bin;%PATH%
set VIX_COMPILATION_MODE=PRECOMPILED_NIF_AND_LIBVIPS
cd /d "%~dp0apps\api"
mix deps.compile
