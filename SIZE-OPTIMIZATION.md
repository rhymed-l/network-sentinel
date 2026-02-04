# 打包文件大小优化说明

## 为什么 Electron 应用这么大？

### 当前大小：~90 MB

**Electron 应用必须包含**：
- **Chromium 浏览器内核** (~60 MB) - 用于渲染界面
- **Node.js 运行时** (~10 MB) - 用于执行后端逻辑
- **你的应用代码和依赖** (~20 MB)

这就是为什么即使是简单的 Electron 应用也有 60-100 MB 的原因。

## 已应用的优化

### 1. 启用最大压缩
```json
"compression": "maximum"
```
预计减少 5-10%

### 2. 只保留需要的语言包
- 原来：100+ 种语言 (46 MB)
- 现在：仅中文 + 英文 (~1 MB)
- **节省：~45 MB**

### 3. 排除不必要的文件
- Source maps (.map 文件)
- README、CHANGELOG、LICENSE 文件
- TypeScript 类型定义 (.d.ts)
- **节省：~2-3 MB**

### 4. 启用 ASAR 打包
将多个文件打包成单个归档文件，减少体积。

## 重新打包测试优化效果

运行以下命令重新打包：
```bash
npm run build:win
```

**预期优化结果**：
- 优化前：~90 MB
- 优化后：~40-50 MB
- **减少：约 40-50%**

## 进一步优化建议

### 1. 替换 Ant Design（最有效）⭐

**问题**：Ant Design 非常大（~30 MB），即使只用几个组件

**解决方案 A - 使用原生组件**：
- 用原生 HTML/CSS 替换简单组件
- 只在复杂组件（表格、Modal）使用第三方库
- **可减少：20-25 MB**

**解决方案 B - 换用轻量级 UI 库**：
- 使用 DaisyUI (Tailwind CSS) - 几乎零体积
- 使用 React Spectrum - 较轻量
- **可减少：15-20 MB**

### 2. 按需加载 Ant Design 组件

如果必须使用 Ant Design，配置按需加载：

安装插件：
```bash
npm install babel-plugin-import --save-dev
```

修改 `vite.config.ts`：
```typescript
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [
    react({
      babel: {
        plugins: [
          ['import', { libraryName: 'antd', style: false }]
        ]
      }
    })
  ]
})
```

**可减少：5-10 MB**

### 3. 使用 Electron 的打包优化选项

在 `package.json` 中添加：
```json
"build": {
  "electronCompile": false,
  "nodeGypRebuild": false,
  "buildDependenciesFromSource": false
}
```

### 4. 排除开发依赖

确保 `devDependencies` 中的包不会被打包：
```json
"files": [
  "out/**/*",
  "!out/**/node_modules/@types/**",
  "!out/**/node_modules/typescript/**"
]
```

## 大小对比（其他 Electron 应用）

| 应用 | 大小 |
|------|------|
| VS Code | ~300 MB |
| Discord | ~150 MB |
| Slack | ~200 MB |
| 你的应用（优化前） | ~90 MB |
| 你的应用（优化后） | ~40-50 MB ⭐ |

## 替代方案：其他框架

如果对大小要求极高，可以考虑：

### Tauri（Rust + WebView）
- 打包大小：3-5 MB
- 使用系统自带浏览器
- 学习曲线较陡
- 性能更好

### Wails（Go + WebView）
- 打包大小：5-10 MB
- 使用系统自带浏览器
- Go 语言开发后端

### NW.js
- 与 Electron 类似
- 略小一些（10-20%）

## 推荐优化步骤

**立即可做**（已完成）：
- ✅ 语言包优化
- ✅ 文件排除
- ✅ 最大压缩

**效果最好**（需要改代码）：
- 🔄 替换 Ant Design 为轻量级库
- 🔄 移除不必要的依赖

**长期考虑**：
- 💭 迁移到 Tauri（极小体积）

## 实际建议

对于网络监控这种工具类应用：
1. **优化后的 40-50 MB 已经很不错了**
2. 用户更关心功能和稳定性，不太在意安装包大小
3. 如果需要更小，建议换用 Tauri
4. 如果必须用 Electron，当前优化已经是性价比最高的方案

## 测试优化结果

优化后运行：
```bash
npm run build:win
```

查看新的文件大小：
```bash
ls -lh release/
```
