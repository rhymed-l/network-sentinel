import { app, BrowserWindow, ipcMain, Notification } from 'electron'
import path from 'path'
import { IpcChannel, MonitorTarget, GlobalConfig } from '../src/types'
import { Database } from './modules/database'
import { DetectionEngine } from './modules/detection'
import { ConfigManager } from './modules/config'

let mainWindow: BrowserWindow | null = null
let database: Database | null = null
let detectionEngine: DetectionEngine | null = null
let configManager: ConfigManager | null = null

/**
 * 创建主窗口
 */
function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      nodeIntegration: false,
      contextIsolation: true,
    },
    title: 'Network Sentinel - 网络哨兵',
  })

  // 开发环境加载本地服务器，生产环境加载打包文件
  if (process.env.NODE_ENV === 'development' || !app.isPackaged) {
    mainWindow.loadURL('http://localhost:5173')
    mainWindow.webContents.openDevTools()
  } else {
    mainWindow.loadFile(path.join(__dirname, '../dist/index.html'))
  }

  mainWindow.on('closed', () => {
    mainWindow = null
  })
}

/**
 * 初始化应用
 */
async function initializeApp() {
  // 获取用户数据目录
  const userDataPath = app.getPath('userData')
  const dbPath = path.join(userDataPath, 'network-sentinel.db')

  // 初始化数据库
  database = new Database(dbPath)
  await database.initialize()

  // 初始化配置管理器
  configManager = new ConfigManager(database)
  await configManager.initialize()

  // 初始化检测引擎
  detectionEngine = new DetectionEngine(database, configManager)

  // 设置检测引擎事件监听
  detectionEngine.on('status-changed', (target: MonitorTarget) => {
    if (mainWindow) {
      mainWindow.webContents.send(IpcChannel.TARGET_STATUS_CHANGED, target)
    }

    // 如果目标离线，发送告警
    if (target.status === 'offline') {
      sendAlarm(target)
    }
  })

  detectionEngine.on('new-log', (log: any) => {
    if (mainWindow) {
      mainWindow.webContents.send(IpcChannel.NEW_LOG, log)
    }
  })

  detectionEngine.on('statistics-updated', (stats: any) => {
    if (mainWindow) {
      mainWindow.webContents.send(IpcChannel.STATISTICS_UPDATED, stats)
    }
  })
}

/**
 * 发送告警
 */
function sendAlarm(target: MonitorTarget) {
  if (!configManager) return

  const config = configManager.getConfig()

  // 声音告警
  if (config.alarm.soundEnabled) {
    // TODO: 播放告警音频
  }

  // 弹窗通知
  if (config.alarm.notificationEnabled) {
    const notification = new Notification({
      title: 'Network Sentinel 告警',
      body: `[${target.name}]:${target.address} 已掉线`,
      urgency: 'critical',
    })
    notification.show()
  }
}

/**
 * 设置 IPC 处理器
 */
function setupIpcHandlers() {
  // 配置相关
  ipcMain.handle(IpcChannel.GET_CONFIG, async () => {
    return configManager?.getConfig()
  })

  ipcMain.handle(IpcChannel.UPDATE_CONFIG, async (_event, config: GlobalConfig) => {
    await configManager?.updateConfig(config)
  })

  // 目标管理
  ipcMain.handle(IpcChannel.GET_TARGETS, async () => {
    return database?.getTargets()
  })

  ipcMain.handle(IpcChannel.ADD_TARGET, async (_event, target: Omit<MonitorTarget, 'id'>) => {
    const newTarget = await database?.addTarget(target)
    // 如果检测正在运行，添加新目标到检测引擎
    if (detectionEngine?.isRunning()) {
      detectionEngine?.addTarget(newTarget!)
    }
    return newTarget
  })

  ipcMain.handle(IpcChannel.UPDATE_TARGET, async (_event, target: MonitorTarget) => {
    await database?.updateTarget(target)
    // 如果检测正在运行，更新检测引擎中的目标
    if (detectionEngine?.isRunning()) {
      detectionEngine?.updateTarget(target)
    }
  })

  ipcMain.handle(IpcChannel.DELETE_TARGET, async (_event, id: string) => {
    await database?.deleteTarget(id)
    // 如果检测正在运行，从检测引擎中移除目标
    if (detectionEngine?.isRunning()) {
      detectionEngine?.removeTarget(id)
    }
  })

  ipcMain.handle(IpcChannel.TOGGLE_TARGET, async (_event, id: string, enabled: boolean) => {
    await database?.toggleTarget(id, enabled)
    // 如果检测正在运行，更新检测引擎中的目标状态
    if (detectionEngine?.isRunning()) {
      if (enabled) {
        const target = await database?.getTargetById(id)
        if (target) {
          detectionEngine?.addTarget(target)
        }
      } else {
        detectionEngine?.removeTarget(id)
      }
    }
  })

  // 检测控制
  ipcMain.handle(IpcChannel.START_CHECKING, async () => {
    const targets = await database?.getTargets()
    if (targets) {
      await detectionEngine?.start(targets.filter((t) => t.enabled))
    }
  })

  ipcMain.handle(IpcChannel.STOP_CHECKING, async () => {
    await detectionEngine?.stop()
  })

  // 日志
  ipcMain.handle(IpcChannel.GET_LOGS, async (_event, limit?: number) => {
    return database?.getLogs(limit)
  })

  ipcMain.handle(IpcChannel.CLEAR_LOGS, async () => {
    await database?.clearLogs()
  })

  ipcMain.handle(IpcChannel.EXPORT_LOGS, async (_event, format: 'csv' | 'json') => {
    // TODO: 实现日志导出功能
    return ''
  })

  // 统计
  ipcMain.handle(IpcChannel.GET_STATISTICS, async () => {
    return detectionEngine?.getStatistics()
  })
}

/**
 * 应用启动
 */
app.whenReady().then(async () => {
  await initializeApp()
  createWindow()
  setupIpcHandlers()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow()
    }
  })
})

/**
 * 应用退出
 */
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    detectionEngine?.stop()
    database?.close()
    app.quit()
  }
})

/**
 * 应用退出前清理
 */
app.on('before-quit', () => {
  detectionEngine?.stop()
  database?.close()
})
