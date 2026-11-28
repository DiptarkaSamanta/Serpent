@echo off
setlocal enableextensions
cd /d "%~dp0"
title NEON SERPENT - BEYOND THE GRID

echo ==================================================
echo   NEON SERPENT - BEYOND THE GRID
echo ==================================================
echo.

set "PY_EXE="
where py >nul 2>&1
if %errorlevel%==0 (
    py -3 --version >nul 2>&1
    if %errorlevel%==0 set "PY_EXE=py -3"
)

if "%PY_EXE%"=="" (
    where python >nul 2>&1
    if %errorlevel%==0 (
        python --version >nul 2>&1
        if %errorlevel%==0 set "PY_EXE=python"
    )
)

if "%PY_EXE%"=="" (
    echo [ERROR] Python 3 was not found in PATH.
    echo Please install Python 3 from https://www.python.org/ and try again.
    echo.
    pause
    exit /b 1
)

set "PORT=8080"
for /f "delims=" %%P in ('%PY_EXE% -c "import socket; p=next((x for x in range(8080, 8100) if socket.socket().connect_ex(('127.0.0.1', x)) != 0), 8080); print(p)"') do set "PORT=%%P"

echo Starting local game server at http://127.0.0.1:%PORT%
echo Keep this window open while playing. Press Ctrl+C to stop.
echo.

start "" /min cmd /c "ping -n 2 127.0.0.1 >nul && start http://127.0.0.1:%PORT%"
%PY_EXE% "%~dp0server.py" %PORT%
