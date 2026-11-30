@echo off
cd /d "%~dp0"
title PayNest Pro - Plug & Play Launcher
echo ============================================
echo   PayNest Pro - Starting Application...
echo ============================================

:: Start XAMPP MySQL automatically if installed and not already running
if exist "C:\xampp\mysql\bin\mysqld.exe" (
    tasklist /FI "IMAGENAME eq mysqld.exe" 2>NUL | find /I /N "mysqld.exe">NUL
    if errorlevel 1 (
        echo Starting XAMPP MySQL...
        start "" /B "C:\xampp\mysql\bin\mysqld.exe" --defaults-file="C:\xampp\mysql\bin\my.ini" --standalone
        timeout /t 3 /nobreak >NUL
    )
)

:: Install dependencies if missing
if not exist "node_modules" (
    echo Installing Node.js dependencies...
    call npm ci
    if errorlevel 1 exit /b 1
)

:: Start Node.js server
echo Launching PayNest Pro server...
call npm start
pause
