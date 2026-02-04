# 快速打包指南 🚀

## 最简单的打包方式

### Windows 用户

双击运行：
- `build-win.bat` - 打包 Windows 版本
- `build-all.bat` - 打包所有平台（注意：Windows 上只能打包 Windows 版）

### macOS/Linux 用户

在终端运行：
```bash
./build.sh
```
然后选择要打包的平台。

---

## 使用 npm 命令打包

```bash
# 单平台打包
npm run build:win    # Windows
npm run build:mac    # macOS
npm run build:linux  # Linux

# 全平台打包
npm run build:all
```

---

## 打包前准备

### 1. 安装依赖（首次）

```bash
npm install
```

### 2. 准备图标（可选但推荐）

在 `resources/` 目录放入以下文件：
- `icon.png` - Linux 图标 (512x512)
- `icon.ico` - Windows 图标
- `icon.icns` - macOS 图标

详见: [resources/README.md](resources/README.md)

**临时方案**: 如果没有图标，可以先注释掉 `package.json` 中的图标路径配置。

---

## 打包输出

打包完成后，文件在 `release/` 目录：

```
release/
├── Network Sentinel Setup 1.0.0.exe        # Windows 安装包
├── Network Sentinel-1.0.0.dmg              # macOS 安装包
└── Network Sentinel-1.0.0.AppImage         # Linux 应用
```

---

## 常见问题

### ❌ 打包失败：找不到图标

**解决**: 临时注释掉图标配置或准备图标文件

在 `package.json` 中找到：
```json
"win": {
  "icon": "resources/icon.ico"  // 注释掉这行
}
```

### ⚠️ Windows 上无法打包 macOS

**解决**: 这是正常的，需要在 macOS 上打包 macOS 版本

跨平台打包限制：
- Windows: 只能打包 Windows
- macOS: 可以打包所有平台 ✅
- Linux: 可以打包 Windows 和 Linux

### 🐌 打包速度很慢

**解决**: 首次打包会下载依赖，后续会快很多

---

## 完整文档

详细的打包说明请查看: [BUILD.md](BUILD.md)

---

## 发布前检查清单

- [ ] 测试应用功能正常
- [ ] 更新版本号 (package.json)
- [ ] 准备应用图标
- [ ] 在目标平台测试安装包
- [ ] 更新更新日志

---

**现在就开始打包吧！** 🎉
