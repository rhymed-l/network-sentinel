import { EventEmitter } from 'events'
import * as net from 'net'
import { exec } from 'child_process'
import { promisify } from 'util'
import { MonitorTarget, CheckResult, Statistics, HistoryLog } from '../../src/types'
import { Database } from './database'
import { ConfigManager } from './config'

const execAsync = promisify(exec)

/**
 * 检测引擎
 */
export class DetectionEngine extends EventEmitter {
  private database: Database
  private configManager: ConfigManager
  private targets: Map<string, MonitorTarget> = new Map()
  private timers: Map<string, NodeJS.Timeout> = new Map()
  private checking: Map<string, boolean> = new Map() // 检测锁，防止并发检测
  private activeCheckCount: number = 0 // 当前正在进行的检测数量
  private running: boolean = false
  private statistics: Statistics = {
    totalTargets: 0,
    onlineCount: 0,
    offlineCount: 0,
    totalChecks: 0,
    runningTime: 0,
  }
  private startTime: number = 0
  private accumulatedTime: number = 0 // 累积的运行时长（包括之前的运行时间）
  private statisticsTimer: NodeJS.Timeout | null = null // 统计更新定时器

  constructor(database: Database, configManager: ConfigManager) {
    super()
    this.database = database
    this.configManager = configManager
  }

  /**
   * 启动检测
   */
  async start(targets: MonitorTarget[]) {
    if (this.running) return

    this.running = true
    this.startTime = Date.now()
    this.targets.clear()
    this.timers.clear()
    this.checking.clear()
    this.activeCheckCount = 0

    // 添加所有启用的目标
    targets.forEach((target) => {
      if (target.enabled) {
        this.addTarget(target)
      }
    })

    // 启动统计更新定时器（每秒更新一次运行时长）
    this.statisticsTimer = setInterval(() => {
      this.emit('statistics-updated', this.getStatistics())
    }, 1000)

    // 添加启动日志
    const config = this.configManager.getConfig()
    this.addLog({
      targetId: 'system',
      targetName: '系统',
      targetAddress: '',
      eventType: 'start',
      latency: null,
      timestamp: new Date().toISOString(),
      message: `检测服务启动 (目标数: ${this.targets.size}, 并发数: ${this.getEffectiveThreadCount()}, 默认间隔: ${config.detection.defaultInterval}ms, 默认超时: ${config.detection.defaultTimeout}ms)`,
    })

    this.emit('statistics-updated', this.getStatistics())
  }

  /**
   * 停止检测
   */
  async stop() {
    if (!this.running) return

    // 累积本次运行时长
    this.accumulatedTime += Date.now() - this.startTime
    this.running = false

    // 清除统计更新定时器
    if (this.statisticsTimer) {
      clearInterval(this.statisticsTimer)
      this.statisticsTimer = null
    }

    // 清除所有定时器
    this.timers.forEach((timer) => clearTimeout(timer))
    this.timers.clear()

    // 清除所有检测锁
    this.checking.clear()
    this.activeCheckCount = 0

    // 重置所有目标状态为 unknown，以便重新启动时可以正确触发告警
    this.targets.forEach((target) => {
      target.status = 'unknown'
      target.currentLatency = null
      target.lastCheckTime = null
      this.database.updateTarget(target)
      // 通知前端状态已更改
      this.emit('status-changed', target)
    })

    // 添加停止日志
    this.addLog({
      targetId: 'system',
      targetName: '系统',
      targetAddress: '',
      eventType: 'stop',
      latency: null,
      timestamp: new Date().toISOString(),
      message: '检测服务停止',
    })

    this.emit('statistics-updated', this.getStatistics())
  }

  /**
   * 添加目标到检测引擎
   */
  addTarget(target: MonitorTarget) {
    if (!this.running) return

    this.targets.set(target.id, target)

    // 开始循环检测
    this.scheduleCheck(target)

    // 更新统计信息
    this.updateStatistics()
  }

  /**
   * 获取目标的有效检测间隔（考虑全局配置）
   */
  private getEffectiveInterval(target: MonitorTarget): number {
    if (target.useGlobalConfig) {
      const config = this.configManager.getConfig()
      return config.detection.defaultInterval
    }
    return target.interval
  }

  /**
   * 获取目标的有效超时时间（考虑全局配置）
   */
  private getEffectiveTimeout(target: MonitorTarget): number {
    if (target.useGlobalConfig) {
      const config = this.configManager.getConfig()
      return config.detection.defaultTimeout
    }
    return target.timeout
  }

  /**
   * 调度检测（检测完成后再等待间隔）
   */
  private async scheduleCheck(target: MonitorTarget) {
    if (!this.running || !this.targets.has(target.id)) {
      return
    }

    // 执行检测
    await this.checkTarget(target)

    // 检测完成后，等待间隔时间，然后再次调度
    const interval = this.getEffectiveInterval(target)
    const timer = setTimeout(() => {
      this.scheduleCheck(target)
    }, interval)

    this.timers.set(target.id, timer)
  }

  /**
   * 更新目标
   */
  updateTarget(target: MonitorTarget) {
    if (!this.running) return

    // 移除旧的定时器
    this.removeTarget(target.id)

    // 添加新的定时器
    this.addTarget(target)
  }

  /**
   * 移除目标
   */
  removeTarget(id: string) {
    const timer = this.timers.get(id)
    if (timer) {
      clearTimeout(timer)
      this.timers.delete(id)
    }

    this.targets.delete(id)
    this.checking.delete(id)

    // 更新统计信息
    this.updateStatistics()
  }

  /**
   * 获取有效的并发数（不能超过目标数量）
   */
  private getEffectiveThreadCount(): number {
    const config = this.configManager.getConfig()
    const targetCount = this.targets.size
    // 实际并发数 = min(配置的线程数, 目标数量)
    return Math.min(config.detection.threadCount, targetCount)
  }

  /**
   * 检测目标
   */
  private async checkTarget(target: MonitorTarget) {
    // 检查是否正在检测中，避免并发检测
    if (this.checking.get(target.id)) {
      return
    }

    // 检查并发数限制
    const maxConcurrent = this.getEffectiveThreadCount()
    if (this.activeCheckCount >= maxConcurrent) {
      return
    }

    // 设置检测锁
    this.checking.set(target.id, true)
    this.activeCheckCount++

    try {
      // 保存之前的状态
      const previousStatus = target.status

      let result: CheckResult

      // 获取有效的超时时间（考虑全局配置）
      const timeout = this.getEffectiveTimeout(target)

      // 根据检测类型选择检测方法
      if (target.checkType === 'ping') {
        result = await this.pingCheck(target.address, timeout)
      } else {
        result = await this.portCheck(target.address, target.port!, timeout)
      }

      // 如果失败，重试一次
      if (!result.success) {
        await new Promise((resolve) => setTimeout(resolve, 500))

        if (target.checkType === 'ping') {
          result = await this.pingCheck(target.address, timeout)
        } else {
          result = await this.portCheck(target.address, target.port!, timeout)
        }
      }

      // 如果检测引擎已经停止，直接返回，不处理结果
      if (!this.running) {
        return
      }

      // 更新目标状态
      target.status = result.success ? 'online' : 'offline'
      target.currentLatency = result.latency
      target.lastCheckTime = new Date().toISOString()

      // 更新平均延迟
      if (result.success && result.latency) {
        if (target.avgLatency === 0) {
          target.avgLatency = result.latency
        } else {
          // 使用移动平均
          target.avgLatency = (target.avgLatency * 0.7 + result.latency * 0.3)
        }
      }

      // 如果变为离线状态（从任何非离线状态变为离线），增加掉线次数并记录日志
      if (previousStatus !== 'offline' && target.status === 'offline') {
        // 从任何非离线状态变为离线都增加掉线次数
        target.offlineCount++

        // 添加离线日志（包括第一次检测就离线的情况，需要告警）
        this.addLog({
          targetId: target.id,
          targetName: target.name,
          targetAddress: target.address,
          eventType: 'offline',
          latency: null,
          timestamp: target.lastCheckTime,
          message: `[${target.name}].${target.address} 已掉线`,
        })
      }

      // 只有从离线恢复到在线时才记录日志（不包括第一次检测就在线的情况）
      if (previousStatus === 'offline' && target.status === 'online') {
        this.addLog({
          targetId: target.id,
          targetName: target.name,
          targetAddress: target.address,
          eventType: 'online',
          latency: result.latency,
          timestamp: target.lastCheckTime,
          message: `[${target.name}].${target.address} 恢复在线`,
        })
      }

      // 更新数据库
      this.database.updateTarget(target)

      // 更新内存中的目标
      this.targets.set(target.id, target)

      // 触发状态变化事件
      if (previousStatus !== target.status) {
        this.emit('status-changed', target)
      }

      // 更新统计信息
      this.statistics.totalChecks++
      this.updateStatistics()
    } finally {
      // 释放检测锁
      this.checking.delete(target.id)
      // 防止并发计数变成负数
      if (this.activeCheckCount > 0) {
        this.activeCheckCount--
      }
    }
  }

  /**
   * Ping 检测（使用系统 ping 命令）
   */
  private async pingCheck(host: string, timeout: number): Promise<CheckResult> {
    try {
      const startTime = Date.now()

      // Windows 使用 -n 1 表示发送1个包，-w 表示超时时间（毫秒）
      const command = process.platform === 'win32'
        ? `ping -n 1 -w ${timeout} ${host}`
        : `ping -c 1 -W ${Math.ceil(timeout / 1000)} ${host}`

      const { stdout } = await execAsync(command)
      const latency = Date.now() - startTime

      // 检查 ping 是否成功
      if (stdout.includes('TTL=') || stdout.includes('ttl=')) {
        // 尝试提取延迟时间
        const match = stdout.match(/时间[=<](\d+)ms|time[=<](\d+)ms/i)
        const extractedLatency = match ? parseInt(match[1] || match[2]) : latency

        return { success: true, latency: extractedLatency }
      } else {
        return { success: false, latency: null, error: 'Host unreachable' }
      }
    } catch (error: any) {
      return { success: false, latency: null, error: error.message }
    }
  }

  /**
   * 端口检测
   */
  private portCheck(host: string, port: number, timeout: number): Promise<CheckResult> {
    return new Promise((resolve) => {
      const startTime = Date.now()
      const socket = new net.Socket()

      const onConnect = () => {
        const latency = Date.now() - startTime
        socket.destroy()
        resolve({ success: true, latency })
      }

      const onError = (error: Error) => {
        socket.destroy()
        resolve({ success: false, latency: null, error: error.message })
      }

      const onTimeout = () => {
        socket.destroy()
        resolve({ success: false, latency: null, error: 'Timeout' })
      }

      socket.setTimeout(timeout)
      socket.once('connect', onConnect)
      socket.once('error', onError)
      socket.once('timeout', onTimeout)

      socket.connect(port, host)
    })
  }

  /**
   * 添加日志
   */
  private addLog(log: Omit<HistoryLog, 'id'>) {
    this.database.addLog(log)
    this.emit('new-log', log)
  }

  /**
   * 更新统计信息
   */
  private updateStatistics() {
    let onlineCount = 0
    let offlineCount = 0

    this.targets.forEach((target) => {
      if (target.status === 'online') {
        onlineCount++
      } else if (target.status === 'offline') {
        offlineCount++
      }
    })

    // 计算总运行时长：累积时长 + 本次运行时长
    const currentRunningTime = this.running
      ? this.accumulatedTime + (Date.now() - this.startTime)
      : this.accumulatedTime

    this.statistics = {
      totalTargets: this.targets.size,
      onlineCount,
      offlineCount,
      totalChecks: this.statistics.totalChecks,
      runningTime: currentRunningTime,
    }

    this.emit('statistics-updated', this.statistics)
  }

  /**
   * 获取统计信息
   */
  getStatistics(): Statistics {
    // 计算总运行时长：累积时长 + 本次运行时长
    const currentRunningTime = this.running
      ? this.accumulatedTime + (Date.now() - this.startTime)
      : this.accumulatedTime

    return {
      ...this.statistics,
      runningTime: currentRunningTime,
    }
  }

  /**
   * 是否正在运行
   */
  isRunning(): boolean {
    return this.running
  }
}
