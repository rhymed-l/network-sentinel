# PowerShell script to build Windows package
# Right-click this file and select "Run with PowerShell" (as Administrator)

Write-Host "=====================================" -ForegroundColor Cyan
Write-Host "Network Sentinel - Windows Build" -ForegroundColor Cyan
Write-Host "=====================================" -ForegroundColor Cyan
Write-Host ""

# Check if running as administrator
$isAdmin = ([Security.Principal.WindowsPrincipal] [Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)

if (-not $isAdmin) {
    Write-Host "[WARNING] Not running as administrator!" -ForegroundColor Yellow
    Write-Host "Some features may not work. Consider running as administrator." -ForegroundColor Yellow
    Write-Host ""
    $continue = Read-Host "Continue anyway? (y/n)"
    if ($continue -ne 'y') {
        Write-Host "Cancelled." -ForegroundColor Red
        pause
        exit 1
    }
} else {
    Write-Host "Administrator rights confirmed!" -ForegroundColor Green
    Write-Host ""
    Write-Host "Cleaning old files..."
    Remove-Item -Path "release" -Recurse -Force -ErrorAction SilentlyContinue
    Remove-Item -Path "$env:LOCALAPPDATA\electron-builder\Cache\winCodeSign" -Recurse -Force -ErrorAction SilentlyContinue
}

Write-Host ""
Write-Host "Building Windows package..." -ForegroundColor Cyan
Write-Host ""

# Run the build
npm run build:win

if ($LASTEXITCODE -eq 0) {
    Write-Host ""
    Write-Host "=====================================" -ForegroundColor Green
    Write-Host "Build successful!" -ForegroundColor Green
    Write-Host "Output directory: release\" -ForegroundColor Green
    Write-Host "=====================================" -ForegroundColor Green
    Write-Host ""

    # Open release folder
    if (Test-Path "release") {
        explorer release
    }
} else {
    Write-Host ""
    Write-Host "=====================================" -ForegroundColor Red
    Write-Host "Build failed!" -ForegroundColor Red
    Write-Host "Please check the error messages above." -ForegroundColor Red
    Write-Host "=====================================" -ForegroundColor Red
    Write-Host ""
}

Write-Host ""
Write-Host "Press any key to continue..."
$null = $Host.UI.RawUI.ReadKey("NoEcho,IncludeKeyDown")
