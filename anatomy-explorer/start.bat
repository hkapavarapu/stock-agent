@echo off
REM ---------------------------------------------------------------------------
REM  Human Anatomy Explorer
REM
REM  Double-click this file to run the site on your own machine. It installs
REM  dependencies the first time, starts the local server, and opens the site
REM  in your browser. Close this window to stop the server.
REM
REM  Requires Node.js 20 or newer. If it is missing, this file says so and
REM  opens the download page.
REM ---------------------------------------------------------------------------
setlocal
cd /d "%~dp0"
title Human Anatomy Explorer

echo.
echo  Human Anatomy Explorer
echo  %CD%
echo.

REM --- Node ------------------------------------------------------------------
where node >nul 2>nul
if errorlevel 1 goto no_node

REM Written to a file rather than read through FOR /F, because the quoting
REM rules inside FOR /F turn command strings like this into a minefield.
node -p "parseInt(process.versions.node)" > "%TEMP%\anatomy_node.txt" 2>nul
set "NODE_MAJOR="
if exist "%TEMP%\anatomy_node.txt" set /p NODE_MAJOR=<"%TEMP%\anatomy_node.txt"
del "%TEMP%\anatomy_node.txt" >nul 2>nul
if "%NODE_MAJOR%"=="" set "NODE_MAJOR=0"
if %NODE_MAJOR% LSS 20 goto old_node

REM --- Dependencies ----------------------------------------------------------
if not exist "node_modules\vite" (
    echo  Installing dependencies. The first run takes a couple of minutes.
    echo.
    call npm install
    if errorlevel 1 goto install_failed
    echo.
)

REM --- Pick a free port ------------------------------------------------------
powershell -NoProfile -ExecutionPolicy Bypass -Command "$p = 5173; while ($p -lt 5200) { try { $l = New-Object -TypeName System.Net.Sockets.TcpListener -ArgumentList ([System.Net.IPAddress]::Loopback, $p); $l.Start(); $l.Stop(); break } catch { $p = $p + 1 } }; Write-Output $p" > "%TEMP%\anatomy_port.txt" 2>nul
set "PORT="
if exist "%TEMP%\anatomy_port.txt" set /p PORT=<"%TEMP%\anatomy_port.txt"
del "%TEMP%\anatomy_port.txt" >nul 2>nul
if "%PORT%"=="" set "PORT=5173"
set "URL=http://localhost:%PORT%/"

REM --- Open the browser as soon as the server answers ------------------------
start "" /b powershell -NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -Command "$u = '%URL%'; for ($i = 0; $i -lt 90; $i++) { try { $null = Invoke-WebRequest -Uri $u -UseBasicParsing -TimeoutSec 2; Start-Process $u; break } catch { Start-Sleep -Milliseconds 700 } }"

echo  Starting the local server on %URL%
echo  Your browser opens automatically. Close this window to stop the server.
echo.

call npm run dev -- --port %PORT% --strictPort

echo.
echo  The server has stopped.
pause
exit /b 0

:no_node
echo  Node.js is not installed.
echo.
echo  Install the LTS build from https://nodejs.org, then run this file again.
echo  Opening the download page for you.
start "" "https://nodejs.org/en/download"
echo.
pause
exit /b 1

:old_node
echo  Node.js 20 or newer is required. This machine has:
node -v
echo.
echo  Install the LTS build from https://nodejs.org, then run this file again.
start "" "https://nodejs.org/en/download"
echo.
pause
exit /b 1

:install_failed
echo.
echo  Dependency installation failed.
echo  Check your internet connection and run this file again.
echo.
pause
exit /b 1
