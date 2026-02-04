# Network Sentinel - 网络哨兵

一款基于 Electron + React + TypeScript 的桌面应用程序，用于实时监控网络目标的连通性，提供断线告警和历史记录查询功能。

## 技术栈

- **前端**: React 18 + TypeScript
- **UI 组件库**: Ant Design
- **桌面框架**: Electron
- **构建工具**: Vite
- **数据库**: SQLite (better-sqlite3)
- **网络检测**:
  - Ping检测: net-ping
  - 端口检测: Node.js net 模块

## 功能特性

### 第一阶段 MVP（已完成）

- ✅ 目标管理（添加、编辑、删除监控目标）
- ✅ Ping 检测功能
- ✅ 端口检测功能
- ✅ 实时状态显示（表格形式）
- ✅ 实时日志显示
- ✅ 基础告警（弹窗通知）
- ✅ 全局配置管理
- ✅ 数据持久化（SQLite）
- ✅ 统计信息展示

## 项目结构

```
network-sentinel/
├── electron/                # Electron 主进程代码
│   ├── main.ts             # 主进程入口
│   ├── preload.ts          # 预加载脚本
│   └── modules/            # 核心模块
│       ├── database.ts     # 数据库管理
│       ├── config.ts       # 配置管理
│       └── detection.ts    # 检测引擎
├── src/                    # React 前端代码
│   ├── components/         # React 组件
│   │   ├── Toolbar.tsx     # 工具栏
│   │   ├── TargetTable.tsx # 目标列表表格
│   │   ├── LogPanel.tsx    # 日志面板
│   │   ├── StatusBar.tsx   # 状态栏
│   │   ├── TargetModal.tsx # 添加/编辑目标对话框
│   │   └── SettingsModal.tsx # 设置对话框
│   ├── types/              # TypeScript 类型定义
│   │   └── index.ts
│   ├── utils/              # 工具函数
│   │   └── constants.ts    # 常量定义
│   ├── App.tsx             # 主应用组件
│   ├── main.tsx            # React 入口
│   └── index.css           # 全局样式
├── package.json            # 项目配置
├── tsconfig.json           # TypeScript 配置
├── vite.config.ts          # Vite 配置
└── index.html              # HTML 模板
```

## 安装和运行

### 1. 安装依赖

```bash
npm install
```

### 2. 开发模式运行

```bash
npm run electron:dev
```

这将启动 Vite 开发服务器和 Electron 应用。

### 3. 构建生产版本

```bash
npm run electron:build
```

构建产物将输出到 `release` 目录。

## 使用说明

### 添加监控目标

1. 点击顶部工具栏的 "添加" 按钮
2. 填写主机名（如：I1, I2, 服务器A）
3. 填写目标地址（IP或域名）
4. 选择检测方式（Ping检测/端口检测）
5. 如果选择端口检测，需要填写端口号
6. 可选择使用全局配置或自定义检测间隔和超时时间
7. 点击"保存"

### 启动检测

1. 添加监控目标后，点击工具栏的 "启动" 按钮
2. 系统开始自动检测所有启用的目标
3. 实时查看目标状态、延迟、掉线统计等信息
4. 底部日志区域显示状态变化事件

### 管理目标

- **编辑**: 点击目标行的"编辑"按钮
- **删除**: 点击目标行的"删除"按钮（需确认）
- **查看状态**: 表格实时显示目标的在线/离线状态

### 系统设置

点击工具栏的"设置"按钮，可配置：

- **全局配置**: 检测线程数、默认检测间隔、默认超时时间
- **告警设置**: 声音告警、弹窗通知、恢复通知、告警冷却时间
- **界面设置**: 开机自启、托盘最小化、启动时自动检测、日志显示条数
- **数据管理**: 历史记录保留天数

## 数据存储

所有数据存储在 SQLite 数据库中：

- **配置数据**: 全局配置、用户偏好设置
- **监控目标**: 目标列表及其配置
- **历史日志**: 状态变化事件、检测记录

数据库文件位置：`%AppData%/network-sentinel/network-sentinel.db` (Windows)

## 注意事项

### Windows 环境

- net-ping 库在 Windows 上需要管理员权限才能使用 ICMP Ping
- 建议以管理员身份运行应用以获得完整功能

### 端口检测

- 端口检测使用 TCP 连接，不需要特殊权限
- 适用于检测 HTTP、HTTPS、SSH 等服务

## 开发计划

### 第二阶段（待开发）

- [ ] 历史记录查询界面
- [ ] 数据导出功能（CSV/JSON）
- [ ] 系统托盘功能
- [ ] 声音告警功能（添加音频文件）

### 第三阶段（待开发）

- [ ] 延迟趋势图（ECharts）
- [ ] 多目标对比
- [ ] 告警规则优化
- [ ] 性能优化

### 第四阶段（待开发）

- [ ] 应用打包（Windows/macOS/Linux）
- [ ] 自动更新功能
- [ ] 完善文档

## 许可证

MIT

## 作者

Network Sentinel Team
