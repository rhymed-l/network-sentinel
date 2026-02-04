/**
 * 监控目标配置
 */
export interface MonitorTarget {
  id: string
  name: string // 用户自定义主机名（如 I1、I2、服务器A 等）
  address: string // IP或域名
  checkType: 'ping' | 'port' // 检测类型
  port?: number // 端口号（仅端口检测时有值）
  useGlobalConfig: boolean // 是否使用全局配置
  interval: number // 检测间隔（毫秒）
  timeout: number // 超时时间（毫秒）
  enabled: boolean // 是否启用
  status: 'online' | 'offline' | 'unknown' // 当前状态
  currentLatency: number | null // 当前延迟（ms）
  avgLatency: number // 平均延迟（ms）
  offlineCount: number // 掉线次数
  lastCheckTime: string | null // 最后检测时间
  createdAt: string // 创建时间
}

/**
 * 历史记录/日志
 */
export interface HistoryLog {
  id: number
  targetId: string
  targetName: string // 用户设置的主机名
  targetAddress: string // 目标地址
  eventType: 'offline' | 'online' | 'start' | 'stop' // 事件类型
  latency: number | null // 延迟（ms），离线时为null
  timestamp: string // 时间戳
  message: string // 格式化消息
}

/**
 * 全局配置
 */
export interface GlobalConfig {
  detection: {
    threadCount: number // 检测线程数
    defaultInterval: number // 默认检测间隔（毫秒）
    defaultTimeout: number // 默认超时时间（毫秒）
  }
  alarm: {
    soundEnabled: boolean // 启用声音告警
    soundVolume: number // 告警音量
    soundFile: string // 告警音频文件
    notificationEnabled: boolean // 启用弹窗通知
    notificationColor: string // 通知颜色
    notificationDuration: number // 显示时长（秒）
    recoveryNotification: boolean // 恢复时通知
    workingHoursOnly: boolean // 仅在工作时间告警
    workingHours: {
      start: string // 开始时间
      end: string // 结束时间
    }
    cooldownMinutes: number // 告警冷却时间（分钟）
  }
  ui: {
    autoStart: boolean // 开机自动启动
    minimizeToTray: boolean // 最小化到系统托盘
    closeToTray: boolean // 关闭按钮最小化到托盘
    startCheckingOnLaunch: boolean // 启动时自动开始检测
    logDisplayLimit: number // 日志显示条数
  }
  data: {
    historyRetentionDays: number // 历史记录保留天数
  }
}

/**
 * 检测结果
 */
export interface CheckResult {
  success: boolean
  latency: number | null
  error?: string
}

/**
 * 统计信息
 */
export interface Statistics {
  totalTargets: number
  onlineCount: number
  offlineCount: number
  totalChecks: number
  runningTime: number // 运行时长（毫秒）
}

/**
 * 应用状态
 */
export interface AppState {
  isRunning: boolean // 是否正在检测
  targets: MonitorTarget[]
  logs: HistoryLog[]
  config: GlobalConfig
  statistics: Statistics
}

/**
 * IPC 通信频道
 */
export const IpcChannel = {
  // 配置相关
  GET_CONFIG: 'get-config',
  UPDATE_CONFIG: 'update-config',

  // 目标管理
  GET_TARGETS: 'get-targets',
  ADD_TARGET: 'add-target',
  UPDATE_TARGET: 'update-target',
  DELETE_TARGET: 'delete-target',
  TOGGLE_TARGET: 'toggle-target',

  // 检测控制
  START_CHECKING: 'start-checking',
  STOP_CHECKING: 'stop-checking',
  IS_CHECKING: 'is-checking',

  // 日志
  GET_LOGS: 'get-logs',
  CLEAR_LOGS: 'clear-logs',
  EXPORT_LOGS: 'export-logs',

  // 统计
  GET_STATISTICS: 'get-statistics',

  // 事件通知
  TARGET_STATUS_CHANGED: 'target-status-changed',
  NEW_LOG: 'new-log',
  STATISTICS_UPDATED: 'statistics-updated',
  CHECKING_STATUS_CHANGED: 'checking-status-changed',
} as const
