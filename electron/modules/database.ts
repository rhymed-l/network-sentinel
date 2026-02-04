import { v4 as uuidv4 } from 'uuid'
import { promises as fs } from 'fs'
import path from 'path'
import { MonitorTarget, HistoryLog, GlobalConfig } from '../../src/types'
import { DEFAULT_CONFIG } from '../constants'

interface DatabaseData {
  targets: MonitorTarget[]
  logs: HistoryLog[]
  config: GlobalConfig
}

/**
 * 数据库管理类（使用 JSON 文件存储）
 */
export class Database {
  private data: DatabaseData = {
    targets: [],
    logs: [],
    config: DEFAULT_CONFIG
  }
  private dbPath: string
  private saveTimer: NodeJS.Timeout | null = null
  private logIdCounter: number = 0

  constructor(dbPath: string) {
    // 将 .db 后缀改为 .json
    this.dbPath = dbPath.replace(/\.db$/, '.json')
  }

  /**
   * 初始化数据库
   */
  async initialize() {
    try {
      // 尝试从文件加载数据
      const fileContent = await fs.readFile(this.dbPath, 'utf-8')
      this.data = JSON.parse(fileContent)

      // 日志不持久化，每次启动时清空
      this.data.logs = []
      this.logIdCounter = 0

      // 重置所有目标状态为 unknown（每次启动时重置，包括清除掉线次数）
      this.data.targets = this.data.targets.map(target => ({
        ...target,
        status: 'unknown' as const,
        currentLatency: null,
        avgLatency: 0,
        lastCheckTime: null,
        offlineCount: 0,
      }))

      // 保存重置后的状态
      await this.save()
    } catch (error) {
      // 文件不存在或解析失败，使用默认数据
      this.data = {
        targets: [],
        logs: [],
        config: DEFAULT_CONFIG
      }
      this.logIdCounter = 0
      await this.save()
    }
  }

  /**
   * 保存数据到文件（防抖）
   */
  private async save() {
    // 清除之前的定时器
    if (this.saveTimer) {
      clearTimeout(this.saveTimer)
    }

    // 设置新的定时器，500ms 后保存
    this.saveTimer = setTimeout(async () => {
      try {
        // 确保目录存在
        const dir = path.dirname(this.dbPath)
        await fs.mkdir(dir, { recursive: true })

        // 保存数据时排除日志（日志不持久化）
        const dataToSave = {
          ...this.data,
          logs: []
        }
        await fs.writeFile(this.dbPath, JSON.stringify(dataToSave, null, 2), 'utf-8')
      } catch (error) {
        console.error('Failed to save database:', error)
      }
    }, 500)
  }

  /**
   * 获取全局配置
   */
  getConfig(): GlobalConfig {
    return this.data.config
  }

  /**
   * 更新全局配置
   */
  updateConfig(config: GlobalConfig) {
    this.data.config = config
    this.save()
  }

  /**
   * 获取所有监控目标
   */
  getTargets(): MonitorTarget[] {
    return [...this.data.targets]
  }

  /**
   * 根据ID获取目标
   */
  getTargetById(id: string): MonitorTarget | null {
    return this.data.targets.find(t => t.id === id) || null
  }

  /**
   * 添加监控目标
   */
  addTarget(target: Omit<MonitorTarget, 'id' | 'createdAt'>): MonitorTarget {
    const newTarget: MonitorTarget = {
      ...target,
      id: uuidv4(),
      createdAt: new Date().toISOString()
    }
    this.data.targets.push(newTarget)
    this.save()
    return newTarget
  }

  /**
   * 更新监控目标
   */
  updateTarget(target: MonitorTarget) {
    const index = this.data.targets.findIndex(t => t.id === target.id)
    if (index !== -1) {
      this.data.targets[index] = target
      this.save()
    }
  }

  /**
   * 删除监控目标
   */
  deleteTarget(id: string) {
    this.data.targets = this.data.targets.filter(t => t.id !== id)
    this.save()
  }

  /**
   * 切换目标启用状态
   */
  toggleTarget(id: string, enabled: boolean) {
    const target = this.data.targets.find(t => t.id === id)
    if (target) {
      target.enabled = enabled

      // 如果禁用目标，清除检测结果
      if (!enabled) {
        target.status = 'unknown'
        target.currentLatency = null
        target.avgLatency = 0
        target.lastCheckTime = null
      }

      this.save()
    }
  }

  /**
   * 添加日志
   */
  addLog(log: Omit<HistoryLog, 'id'>) {
    this.logIdCounter++
    const newLog: HistoryLog = {
      ...log,
      id: this.logIdCounter
    }
    this.data.logs.unshift(newLog) // 新日志添加到开头

    // 限制日志数量，避免内存占用过大
    if (this.data.logs.length > 10000) {
      this.data.logs = this.data.logs.slice(0, 5000)
    }

    // 日志不持久化到文件，仅保存在内存中
    // this.save()
  }

  /**
   * 获取日志
   */
  getLogs(limit: number = 500): HistoryLog[] {
    return this.data.logs.slice(0, limit)
  }

  /**
   * 清空日志
   */
  clearLogs() {
    this.data.logs = []
    this.logIdCounter = 0
    // 日志不持久化到文件
    // this.save()
  }

  /**
   * 清理旧日志
   */
  cleanOldLogs(days: number) {
    const cutoffDate = new Date()
    cutoffDate.setDate(cutoffDate.getDate() - days)
    const cutoffISO = cutoffDate.toISOString()

    this.data.logs = this.data.logs.filter(log => log.timestamp >= cutoffISO)
    // 日志不持久化到文件
    // this.save()
  }

  /**
   * 关闭数据库连接
   */
  close() {
    // 立即保存
    if (this.saveTimer) {
      clearTimeout(this.saveTimer)
      this.saveTimer = null
    }

    // 同步保存（关闭时确保数据已保存，日志不持久化）
    try {
      const dir = path.dirname(this.dbPath)
      require('fs').mkdirSync(dir, { recursive: true })
      const dataToSave = {
        ...this.data,
        logs: []
      }
      require('fs').writeFileSync(this.dbPath, JSON.stringify(dataToSave, null, 2), 'utf-8')
    } catch (error) {
      console.error('Failed to save database on close:', error)
    }
  }
}
