@echo off
chcp 65001 >nul
echo =====================================
echo Network Sentinel - 全平台打包脚本
echo =====================================
echo.
echo 警告: 在 Windows 上只能打包 Windows 版本
echo 如需打包所有平台，请在 macOS 或 Linux 上运行
echo.
echo 正在打包所有平台...
echo.

call npm run build:all

if %errorlevel% equ 0 (
    echo.
    echo =====================================
    echo 打包成功！
    echo 输出目录: release/
    echo =====================================
    echo.
    explorer release
) else (
    echo.
    echo =====================================
    echo 打包失败，请查看错误信息
    echo =====================================
    echo.
)

pause
