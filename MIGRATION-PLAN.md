# 应用简化与优化方案

## 当前状况

- 应用体积：90 MB
- 数据存储：SQLite（仅用于配置存储）
- 日志：不需要持久化

## 优化目标

- 移除 SQLite 依赖
- 简化数据存储（JSON 文件）
- 减小打包体积

---

## 方案对比

| 方案 | 体积 | 开发时间 | 技术栈 | 推荐度 |
|------|------|----------|--------|--------|
| **Tauri 重构** | **3-5 MB** | 2-3 天 | Rust + React | ⭐⭐⭐⭐⭐ 强烈推荐 |
| Electron 简化 | 80 MB | 2-4 小时 | Node + React | ⭐⭐⭐ 可以接受 |
| Web 应用 | < 1 MB | 1-2 天 | 任意后端 + React | ⭐⭐⭐⭐ 值得考虑 |

---

## 方案 1: Tauri 重构（推荐）

### 为什么特别适合你的项目？

你的应用逻辑非常简单，没有复杂的数据库操作，这正是 Tauri 的甜蜜点！

### 需要迁移的功能

#### 1. 配置管理（超简单）

**现在（Electron + SQLite）**：
```typescript
// 需要数据库连接、SQL 查询等
await database.getConfig()
await database.updateConfig(config)
```

**迁移后（Tauri + JSON）**：
```rust
// Rust 后端（10 行代码）
use std::fs;
use serde::{Serialize, Deserialize};

#[derive(Serialize, Deserialize)]
struct Config {
    targets: Vec<Target>,
    settings: Settings,
}

#[tauri::command]
fn save_config(config: Config) -> Result<(), String> {
    let json = serde_json::to_string_pretty(&config)
        .map_err(|e| e.to_string())?;
    fs::write("config.json", json)
        .map_err(|e| e.to_string())?;
    Ok(())
}

#[tauri::command]
fn load_config() -> Result<Config, String> {
    let json = fs::read_to_string("config.json")
        .map_err(|e| e.to_string())?;
    serde_json::from_str(&json)
        .map_err(|e| e.to_string())
}
```

**前端调用（不用改）**：
```typescript
import { invoke } from '@tauri-apps/api/tauri'

// 加载配置
const config = await invoke<Config>('load_config')

// 保存配置
await invoke('save_config', { config })
```

#### 2. Ping 检测（一个库搞定）

**Rust 实现（使用 surge-ping 库）**：
```rust
use surge_ping::{Client, Config};
use std::time::Duration;

#[tauri::command]
async fn ping_host(address: String) -> Result<PingResult, String> {
    let client = Client::new(&Config::default())
        .map_err(|e| e.to_string())?;

    let payload = [0; 56];
    let result = client.ping(address.parse().unwrap(), &payload).await;

    match result {
        Ok((_, duration)) => Ok(PingResult {
            success: true,
            latency: duration.as_millis() as u32,
        }),
        Err(_) => Ok(PingResult {
            success: false,
            latency: 0,
        }),
    }
}
```

#### 3. 定时任务（Tokio 异步运行时）

```rust
use tokio::time::{interval, Duration};

async fn start_monitoring(targets: Vec<Target>) {
    let mut interval = interval(Duration::from_secs(5));

    loop {
        interval.tick().await;

        for target in &targets {
            let result = ping_host(target.address.clone()).await;
            // 发送结果到前端
            app_handle.emit_all("ping-result", result).unwrap();
        }
    }
}
```

#### 4. 系统通知（Tauri 内置）

```rust
use tauri::api::notification::Notification;

#[tauri::command]
fn send_notification(title: String, body: String) {
    Notification::new("com.network-sentinel.app")
        .title(&title)
        .body(&body)
        .show()
        .unwrap();
}
```

### 完整迁移步骤

#### 第 1 步：创建 Tauri 项目（5 分钟）

```bash
# 安装 Rust（如果没有）
# Windows: https://rustup.rs/

# 创建项目
npm create tauri-app@latest network-sentinel-tauri
# 选择：React + TypeScript

cd network-sentinel-tauri
```

#### 第 2 步：复制前端代码（30 分钟）

```bash
# 复制你的 React 组件
cp -r ../network-sentinel/src/* ./src/

# 复制样式和资源
cp -r ../network-sentinel/public/* ./public/
```

**需要修改的地方**：
- IPC 通信：从 `window.electron.xxx` 改为 `invoke('xxx')`
- 其他代码：基本不用改

#### 第 3 步：实现 Rust 后端（2-3 小时）

在 `src-tauri/src/main.rs` 实现：
1. 配置读写
2. Ping 检测
3. 定时任务
4. 系统通知

**总共代码量**：~200-300 行 Rust 代码

#### 第 4 步：测试和打包（1 小时）

```bash
# 开发模式
npm run tauri dev

# 打包
npm run tauri build
```

### 需要学习的 Rust 知识

**好消息**：你的应用足够简单，只需要学习：
- 基础语法（1-2 小时）
- 文件操作（30 分钟）
- 异步编程基础（1 小时）

**推荐学习资源**：
- [Rust 官方教程](https://doc.rust-lang.org/book/)（只需看前 5 章）
- [Tauri 官方文档](https://tauri.app/zh-cn/)（中文）

### 预期结果

**开发时间**：
- Rust 新手：2-3 天
- 有编程经验：1-2 天

**最终体积**：
- Windows：3-5 MB
- macOS：4-6 MB
- Linux：3-4 MB

**性能提升**：
- 启动速度：快 50%
- 内存占用：减少 70%
- CPU 占用：减少 50%

---

## 方案 2: Electron 简化（快速方案）

### 移除 SQLite，使用 JSON

#### 第 1 步：创建配置管理模块

新建 `electron/modules/json-storage.ts`：
```typescript
import fs from 'fs'
import path from 'path'
import { app } from 'electron'

interface AppData {
  targets: MonitorTarget[]
  config: GlobalConfig
}

export class JsonStorage {
  private configPath: string
  private data: AppData

  constructor() {
    const userDataPath = app.getPath('userData')
    this.configPath = path.join(userDataPath, 'config.json')
    this.load()
  }

  private load() {
    try {
      const json = fs.readFileSync(this.configPath, 'utf-8')
      this.data = JSON.parse(json)
    } catch {
      this.data = {
        targets: [],
        config: getDefaultConfig()
      }
      this.save()
    }
  }

  private save() {
    fs.writeFileSync(
      this.configPath,
      JSON.stringify(this.data, null, 2)
    )
  }

  getTargets(): MonitorTarget[] {
    return this.data.targets
  }

  addTarget(target: MonitorTarget) {
    this.data.targets.push(target)
    this.save()
  }

  updateTarget(target: MonitorTarget) {
    const index = this.data.targets.findIndex(t => t.id === target.id)
    if (index !== -1) {
      this.data.targets[index] = target
      this.save()
    }
  }

  deleteTarget(id: string) {
    this.data.targets = this.data.targets.filter(t => t.id !== id)
    this.save()
  }

  getConfig(): GlobalConfig {
    return this.data.config
  }

  updateConfig(config: GlobalConfig) {
    this.data.config = config
    this.save()
  }
}
```

#### 第 2 步：替换数据库调用

在 `electron/main.ts` 中：
```typescript
// 删除
import { Database } from './modules/database'
let database: Database | null = null

// 替换为
import { JsonStorage } from './modules/json-storage'
let storage: JsonStorage | null = null

// 初始化时
storage = new JsonStorage()
```

#### 第 3 步：更新 package.json

移除 better-sqlite3：
```bash
npm uninstall better-sqlite3 @types/better-sqlite3
```

#### 预期结果

**开发时间**：2-4 小时
**体积减少**：5-10 MB
**最终体积**：~80 MB

---

## 方案 3: Web 应用（另类思路）

### 架构

```
┌─────────────────────┐
│   Web 前端          │
│   (React + Vite)    │ ← 浏览器访问
└──────────┬──────────┘
           │ HTTP/WebSocket
┌──────────▼──────────┐
│   后端服务          │
│   (Node/Go/Rust)    │ ← 系统托盘运行
│   - Ping 检测       │
│   - 配置管理        │
│   - 实时推送        │
└─────────────────────┘
```

### 优势

- 超小体积（前端资源 < 1 MB）
- 多设备访问
- 可以监控远程主机

### 劣势

- 需要浏览器
- 不如桌面应用方便

---

## 最终建议

### 你的情况

- ✅ 应用逻辑简单（无复杂数据库）
- ✅ 不需要日志持久化
- ✅ 只需要配置存储
- ✅ 对体积有要求

### 推荐方案：Tauri

**理由**：
1. 体积减少 95%（90 MB → 3-5 MB）
2. 开发时间可控（2-3 天）
3. 长期收益大（性能、维护）
4. 你的应用特别适合迁移

### 次选方案：Electron 简化

如果实在不想学 Rust：
1. 移除 SQLite
2. 用 JSON 存储
3. 移除 Ant Design
4. 最终体积：~40 MB

### 快速决策

**选 Tauri，如果**：
- 愿意投入 2-3 天
- 希望长期最优方案
- 对新技术感兴趣

**选 Electron 简化，如果**：
- 时间紧迫
- 不想学 Rust
- 能接受 40-80 MB

---

## 我可以帮你

1. **Tauri 迁移**：我可以帮你写 Rust 后端代码
2. **Electron 简化**：我可以帮你移除 SQLite
3. **技术咨询**：回答任何问题

你想选择哪个方案？需要我提供具体的实现代码吗？
