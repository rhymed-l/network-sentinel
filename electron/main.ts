import { app, BrowserWindow, ipcMain, Notification } from 'electron'
import path from 'path'
import { IpcChannel, MonitorTarget, GlobalConfig } from '../src/types'
import { Database } from './modules/database'
import { DetectionEngine } from './modules/detection'
import { ConfigManager } from './modules/config'

// 设置控制台输出编码为 UTF-8（修复 Windows 乱码问题）
if (process.platform === 'win32') {
  if (process.stdout.setEncoding) {
    process.stdout.setEncoding('utf8')
  }
  if (process.stderr.setEncoding) {
    process.stderr.setEncoding('utf8')
  }
}

let mainWindow: BrowserWindow | null = null
let database: Database | null = null
let detectionEngine: DetectionEngine | null = null
let configManager: ConfigManager | null = null
let currentNotification: Notification | null = null // 当前告警通知（用于替换）
let offlineTargets: Set<string> = new Set() // 离线目标集合

/**
 * 创建主窗口
 */
function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    webPreferences: {
      preload: path.join(__dirname, '../preload/index.js'),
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
    // 如果目标恢复在线，发送恢复通知
    else if (target.status === 'online') {
      sendRecoveryNotification(target)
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
 * 播放告警声音
 */
function playAlarmSound() {
  if (!mainWindow) return

  // 向渲染进程发送播放声音的消息
  mainWindow.webContents.send('play-alarm-sound')
}

/**
 * 发送告警（离线通知）
 */
function sendAlarm(target: MonitorTarget) {
  if (!configManager) return

  const config = configManager.getConfig()

  // 添加到离线目标集合
  offlineTargets.add(target.id)

  // 声音告警
  if (config.alarm.soundEnabled) {
    playAlarmSound()
  }

  // 弹窗通知
  if (config.alarm.notificationEnabled) {
    // 关闭之前的通知
    if (currentNotification) {
      currentNotification.close()
    }

    // 构建通知内容
    const offlineCount = offlineTargets.size
    let body: string
    if (offlineCount === 1) {
      body = `[${target.name}] ${target.address} 已掉线`
    } else {
      body = `[${target.name}] ${target.address} 已掉线\n（共 ${offlineCount} 个目标离线）`
    }

    // 创建新的常驻通知（timeoutType: 'never' 表示不自动关闭）
    currentNotification = new Notification({
      title: '⚠️ Network Sentinel 告警',
      body: body,
      urgency: 'critical',
      timeoutType: 'never', // 常驻通知，需要用户手动关闭
    })

    currentNotification.show()
  }
}

/**
 * 发送恢复通知
 */
function sendRecoveryNotification(target: MonitorTarget) {
  if (!configManager) return

  const config = configManager.getConfig()

  // 从离线目标集合中移除
  offlineTargets.delete(target.id)

  // 如果启用了恢复通知
  if (config.alarm.notificationEnabled && config.alarm.recoveryNotification) {
    // 关闭之前的告警通知
    if (currentNotification && offlineTargets.size === 0) {
      currentNotification.close()
      currentNotification = null
    }

    // 发送恢复通知（自动关闭）
    const recoveryNotification = new Notification({
      title: '✅ Network Sentinel 恢复',
      body: `[${target.name}] ${target.address} 已恢复在线`,
      urgency: 'normal',
    })
    recoveryNotification.show()
  } else if (offlineTargets.size === 0 && currentNotification) {
    // 如果没有离线目标了，关闭告警通知
    currentNotification.close()
    currentNotification = null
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

    // 获取更新后的目标（包含已清除的状态）
    const updatedTarget = database?.getTargetById(id)

    // 如果检测正在运行，更新检测引擎中的目标状态
    if (detectionEngine?.isRunning()) {
      if (enabled) {
        if (updatedTarget) {
          detectionEngine?.addTarget(updatedTarget)
        }
      } else {
        detectionEngine?.removeTarget(id)
      }
    }

    // 通知前端目标状态已更改（包含清除后的状态）
    if (updatedTarget && mainWindow) {
      mainWindow.webContents.send(IpcChannel.TARGET_STATUS_CHANGED, updatedTarget)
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

  ipcMain.handle(IpcChannel.IS_CHECKING, async () => {
    return detectionEngine?.isRunning() || false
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
    const stats = detectionEngine?.getStatistics()
    if (!stats || !database) return stats

    // 从数据库获取启用的目标数量（确保统计准确）
    const allTargets = database.getTargets()
    const enabledTargets = allTargets.filter((t) => t.enabled)

    return {
      ...stats,
      totalTargets: enabledTargets.length,
    }
  })
}

/**
 * 应用启动
 */
app.whenReady().then(async () => {
  await initializeApp()
  createWindow()
  setupIpcHandlers()

  // 检查是否启用了"启动时自动开始检测"
  if (configManager && database && detectionEngine) {
    const config = configManager.getConfig()
    if (config.ui.startCheckingOnLaunch) {
      // 延迟启动，确保窗口已经完全加载
      setTimeout(async () => {
        const targets = database!.getTargets()
        const enabledTargets = targets.filter((t) => t.enabled)
        if (enabledTargets.length > 0) {
          await detectionEngine!.start(enabledTargets)
          console.log('✅ [系统] 启动时自动开始检测')
        }
      }, 1000)
    }
  }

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
