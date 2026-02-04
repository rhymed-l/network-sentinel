import { contextBridge, ipcRenderer } from 'electron'
import { IpcChannel } from '../src/types'

/**
 * Preload script - 提供安全的IPC通信接口
 */
contextBridge.exposeInMainWorld('electronAPI', {
  // 配置相关
  getConfig: () => ipcRenderer.invoke(IpcChannel.GET_CONFIG),
  updateConfig: (config: any) => ipcRenderer.invoke(IpcChannel.UPDATE_CONFIG, config),

  // 目标管理
  getTargets: () => ipcRenderer.invoke(IpcChannel.GET_TARGETS),
  addTarget: (target: any) => ipcRenderer.invoke(IpcChannel.ADD_TARGET, target),
  updateTarget: (target: any) => ipcRenderer.invoke(IpcChannel.UPDATE_TARGET, target),
  deleteTarget: (id: string) => ipcRenderer.invoke(IpcChannel.DELETE_TARGET, id),
  toggleTarget: (id: string, enabled: boolean) =>
    ipcRenderer.invoke(IpcChannel.TOGGLE_TARGET, id, enabled),

  // 检测控制
  startChecking: () => ipcRenderer.invoke(IpcChannel.START_CHECKING),
  stopChecking: () => ipcRenderer.invoke(IpcChannel.STOP_CHECKING),
  isChecking: () => ipcRenderer.invoke(IpcChannel.IS_CHECKING),

  // 日志
  getLogs: (limit?: number) => ipcRenderer.invoke(IpcChannel.GET_LOGS, limit),
  clearLogs: () => ipcRenderer.invoke(IpcChannel.CLEAR_LOGS),
  exportLogs: (format: 'csv' | 'json') => ipcRenderer.invoke(IpcChannel.EXPORT_LOGS, format),

  // 统计
  getStatistics: () => ipcRenderer.invoke(IpcChannel.GET_STATISTICS),

  // 事件监听
  onTargetStatusChanged: (callback: (target: any) => void) => {
    ipcRenderer.on(IpcChannel.TARGET_STATUS_CHANGED, (_event, target) => callback(target))
  },
  onNewLog: (callback: (log: any) => void) => {
    ipcRenderer.on(IpcChannel.NEW_LOG, (_event, log) => callback(log))
  },
  onStatisticsUpdated: (callback: (stats: any) => void) => {
    ipcRenderer.on(IpcChannel.STATISTICS_UPDATED, (_event, stats) => callback(stats))
  },
  onPlayAlarmSound: (callback: () => void) => {
    ipcRenderer.on('play-alarm-sound', () => callback())
  },
  onStopAlarmSound: (callback: () => void) => {
    ipcRenderer.on('stop-alarm-sound', () => callback())
  },
  onCheckingStatusChanged: (callback: (isRunning: boolean) => void) => {
    ipcRenderer.on(IpcChannel.CHECKING_STATUS_CHANGED, (_event, isRunning) => callback(isRunning))
  },

  // 移除监听
  removeListener: (channel: string, callback: any) => {
    ipcRenderer.removeListener(channel, callback)
  },
})

// 类型声明
declare global {
  interface Window {
    electronAPI: {
      getConfig: () => Promise<any>
      updateConfig: (config: any) => Promise<void>
      getTargets: () => Promise<any[]>
      addTarget: (target: any) => Promise<any>
      updateTarget: (target: any) => Promise<void>
      deleteTarget: (id: string) => Promise<void>
      toggleTarget: (id: string, enabled: boolean) => Promise<void>
      startChecking: () => Promise<void>
      stopChecking: () => Promise<void>
      isChecking: () => Promise<boolean>
      getLogs: (limit?: number) => Promise<any[]>
      clearLogs: () => Promise<void>
      exportLogs: (format: 'csv' | 'json') => Promise<string>
      getStatistics: () => Promise<any>
      onTargetStatusChanged: (callback: (target: any) => void) => void
      onNewLog: (callback: (log: any) => void) => void
      onStatisticsUpdated: (callback: (stats: any) => void) => void
      onPlayAlarmSound: (callback: () => void) => void
      onStopAlarmSound: (callback: () => void) => void
      onCheckingStatusChanged: (callback: (isRunning: boolean) => void) => void
      removeListener: (channel: string, callback: any) => void
    }
  }
}
