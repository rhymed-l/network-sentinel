# Windows 打包问题解决方案

## 问题描述

在 Windows 上打包时遇到符号链接权限错误：
```
ERROR: Cannot create symbolic link : 客户端没有所需的特权
```

这是因为 electron-builder 在解压工具时需要创建符号链接，而 Windows 默认不允许普通用户创建符号链接。

## 解决方案（按推荐顺序）

### 方案 1: 以管理员身份运行（最简单）✅

1. **右键点击** `build-win-admin.bat`
2. 选择 **"以管理员身份运行"**
3. 等待打包完成

### 方案 2: 启用 Windows 开发者模式（一劳永逸）⭐

启用开发者模式后，以后所有打包都不需要管理员权限：

1. 打开 **Windows 设置**
2. 进入 **"更新和安全"** > **"开发者选项"**
3. 启用 **"开发人员模式"**
4. 重启电脑（可选，但推荐）
5. 之后就可以直接运行 `npm run build:win` 了

#### Windows 11 路径：
设置 → 隐私和安全性 → 开发者选项 → 开发人员模式

### 方案 3: 在终端以管理员身份运行

1. 按 `Win + X`，选择 **"终端(管理员)"** 或 **"PowerShell(管理员)"**
2. 切换到项目目录：
   ```bash
   cd "c:\Users\me\IdeaProjects\network-sentinel"
   ```
3. 运行打包命令：
   ```bash
   npm run build:win
   ```

### 方案 4: 使用 zip 格式（无需管理员权限）

如果实在无法获取管理员权限，可以改用 zip 打包格式：

1. 修改 `package.json` 中的 win 配置：
   ```json
   "win": {
     "target": ["zip"]
   }
   ```
2. 运行打包：
   ```bash
   npm run build:win
   ```
3. 生成的 zip 文件在 `release/` 目录，解压后可直接运行

## 为什么会出现这个问题？

electron-builder 在打包 Windows 应用时，会下载 winCodeSign 工具用于代码签名。这个工具包含了 macOS 平台的库文件，这些文件使用符号链接来节省空间。在 Windows 上解压这些符号链接需要管理员权限。

虽然我们配置了跳过签名，但 electron-builder 仍然会尝试下载和解压这个工具，导致了权限问题。

## 推荐方案

**推荐使用方案 2（启用开发者模式）**，这是最彻底的解决方案，启用后：
- 不需要管理员权限打包
- 可以创建符号链接（对开发很有用）
- 可以使用更多开发工具
- 不影响系统安全性

如果只是临时打包一次，使用 **方案 1** 最快。

## 打包成功后

打包完成后，在 `release/` 目录会生成：
- `Network Sentinel-1.0.0.exe` (portable 格式) 或
- `Network Sentinel Setup 1.0.0.exe` (NSIS 安装包，如果用 NSIS 格式) 或
- `Network Sentinel-win-1.0.0.zip` (zip 格式，如果用 zip)

## 需要帮助？

如果以上方案都无法解决问题，可以：
1. 查看详细错误日志
2. 确认 Node.js 和 npm 版本
3. 尝试更新 electron-builder: `npm install electron-builder@latest --save-dev`
