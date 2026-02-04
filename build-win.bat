@echo off
echo =====================================
echo Network Sentinel - Windows Build
echo =====================================
echo.
echo Building Windows package...
echo.

call npm run build:win

if %errorlevel% equ 0 (
    echo.
    echo =====================================
    echo Build successful!
    echo Output directory: release/
    echo =====================================
    echo.
    explorer release
) else (
    echo.
    echo =====================================
    echo Build failed. Please check error messages.
    echo =====================================
    echo.
)

pause
