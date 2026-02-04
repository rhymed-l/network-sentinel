#!/bin/bash

echo "====================================="
echo "Network Sentinel - 打包脚本"
echo "====================================="
echo ""
echo "请选择打包平台:"
echo "1) Windows"
echo "2) macOS"
echo "3) Linux"
echo "4) 全平台"
echo ""
read -p "请输入选项 (1-4): " choice

case $choice in
    1)
        echo ""
        echo "正在打包 Windows 版本..."
        npm run build:win
        ;;
    2)
        echo ""
        echo "正在打包 macOS 版本..."
        npm run build:mac
        ;;
    3)
        echo ""
        echo "正在打包 Linux 版本..."
        npm run build:linux
        ;;
    4)
        echo ""
        echo "正在打包所有平台..."
        npm run build:all
        ;;
    *)
        echo "无效的选项"
        exit 1
        ;;
esac

if [ $? -eq 0 ]; then
    echo ""
    echo "====================================="
    echo "打包成功！"
    echo "输出目录: release/"
    echo "====================================="
    echo ""

    if command -v xdg-open &> /dev/null; then
        xdg-open release
    elif command -v open &> /dev/null; then
        open release
    fi
else
    echo ""
    echo "====================================="
    echo "打包失败，请查看错误信息"
    echo "====================================="
    echo ""
    exit 1
fi
