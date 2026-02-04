@echo off
REM Right-click this file and select "Run as administrator"

echo =====================================
echo Network Sentinel - Windows Build
echo (Administrator Rights Required)
echo =====================================
echo.
echo Checking administrator privileges...

net session >nul 2>&1
if %errorlevel% neq 0 (
    echo.
    echo [ERROR] This script requires administrator rights!
    echo.
    echo Please right-click this file and select "Run as administrator"
    echo.
    pause
    exit /b 1
)

echo Administrator rights confirmed!
echo.
echo Cleaning old files...
rmdir /S /Q release 2>nul
rmdir /S /Q "%LOCALAPPDATA%\electron-builder\Cache\winCodeSign" 2>nul

echo.
echo Building Windows package...
echo.

call npm run build:win

if %errorlevel% equ 0 (
    echo.
    echo =====================================
    echo Build successful!
    echo Output directory: release\
    echo =====================================
    echo.
    explorer release
) else (
    echo.
    echo =====================================
    echo Build failed. Please check the error messages above.
    echo =====================================
    echo.
)

pause
