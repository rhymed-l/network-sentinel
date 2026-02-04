# Network Sentinel 打包说明

## 打包命令

项目已配置好所有平台的打包脚本，使用以下命令进行打包：

### 分平台打包

```bash
# 打包 Windows 版本 (生成 .exe 安装包)
npm run build:win

# 打包 macOS 版本 (生成 .dmg 文件，支持 Intel 和 Apple Silicon)
npm run build:mac

# 打包 Linux 版本 (生成 .AppImage 文件)
npm run build:linux
```

### 全平台打包

```bash
# 一次性打包所有平台 (Windows + macOS + Linux)
npm run build:all
```

## 打包产物

所有打包完成的文件将输出到 `release` 目录：

- **Windows**: `release/Network Sentinel Setup x.x.x.exe`
- **macOS**: `release/Network Sentinel-x.x.x.dmg` (支持 Intel 和 ARM64)
- **Linux**: `release/Network Sentinel-x.x.x.AppImage`

## 应用图标准备

为了获得更专业的打包效果，需要准备应用图标：

### 1. Windows 图标 (.ico)
- 文件路径：`resources/icon.ico`
- 推荐尺寸：256x256 像素（包含 16x16, 32x32, 48x48, 256x256 多个尺寸）
- 可使用在线工具：https://www.icoconverter.com/ 将 PNG 转换为 ICO

### 2. macOS 图标 (.icns)
- 文件路径：`resources/icon.icns`
- 推荐尺寸：1024x1024 像素
- 可使用在线工具：https://cloudconvert.com/png-to-icns 将 PNG 转换为 ICNS

### 3. Linux 图标 (.png)
- 文件路径：`resources/icon.png`
- 推荐尺寸：512x512 像素或更高
- 格式：PNG 透明背景

### 快速准备图标

如果你有一个高质量的 PNG 图标（推荐 1024x1024），可以使用以下步骤：

1. 将 PNG 图标命名为 `icon.png` 并放入 `resources/` 目录
2. 使用在线工具转换为 `.ico` 和 `.icns` 格式
3. 将所有三个文件放入 `resources/` 目录

## 注意事项

### 跨平台打包限制

- **在 Windows 上**：只能打包 Windows 版本，无法打包 macOS 和 Linux 版本
- **在 macOS 上**：可以打包所有平台（推荐在 macOS 上进行全平台打包）
- **在 Linux 上**：可以打包 Linux 和 Windows 版本，但无法打包 macOS 版本

### macOS 代码签名（可选）

如果需要对 macOS 应用进行代码签名，需要在 `package.json` 的 `build.mac` 中添加：

```json
"mac": {
  "identity": "你的开发者证书",
  "hardenedRuntime": true,
  "gatekeeperAssess": false,
  "entitlements": "build/entitlements.mac.plist",
  "entitlementsInherit": "build/entitlements.mac.plist"
}
```

### Windows 代码签名（可选）

如果需要对 Windows 应用进行代码签名，可以配置：

```json
"win": {
  "certificateFile": "path/to/certificate.pfx",
  "certificatePassword": "证书密码"
}
```

## 安装包配置

### Windows NSIS 安装程序

- 支持自定义安装目录
- 自动创建桌面快捷方式
- 自动创建开始菜单快捷方式
- 用户可选择安装选项

### macOS DMG

- 拖拽式安装界面
- 支持 Intel (x64) 和 Apple Silicon (arm64) 架构
- 分类为实用工具应用

### Linux AppImage

- 无需安装，下载即可运行
- 需要添加执行权限：`chmod +x Network-Sentinel-x.x.x.AppImage`

## 发布清单

打包前检查：

- [ ] 更新 `package.json` 中的版本号
- [ ] 准备好所有平台的应用图标
- [ ] 测试应用功能正常
- [ ] 更新 README.md 中的更新日志

打包后检查：

- [ ] 在对应平台测试安装包
- [ ] 验证应用图标显示正常
- [ ] 验证应用功能正常运行
- [ ] 检查应用大小是否合理

## 常见问题

### 1. 打包失败：找不到图标文件

如果暂时没有图标文件，可以临时注释掉 `package.json` 中的图标配置：

```json
"win": {
  // "icon": "resources/icon.ico"
}
```

### 2. 打包速度慢

- 首次打包会下载依赖，比较慢
- 后续打包会使用缓存，速度较快
- 使用分平台打包而非全平台打包可以节省时间

### 3. 内存不足

如果打包时内存不足，可以增加 Node.js 内存限制：

```bash
export NODE_OPTIONS="--max-old-space-size=4096"
npm run build:win
```

## 自动化发布（可选）

可以配置 GitHub Actions 进行自动化打包和发布，参考 electron-builder 官方文档：
https://www.electron.build/configuration/publish
