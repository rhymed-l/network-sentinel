import { GlobalConfig } from '../src/types'

/**
 * 默认全局配置
 */
export const DEFAULT_CONFIG: GlobalConfig = {
  detection: {
    threadCount: 3,
    defaultInterval: 5000,
    defaultTimeout: 3000,
  },
  alarm: {
    soundEnabled: true,
    soundVolume: 80,
    soundFile: 'default_alarm.wav',
    notificationEnabled: true,
    notificationColor: '#FF0000',
    notificationDuration: 10,
    recoveryNotification: false,
    workingHoursOnly: false,
    workingHours: {
      start: '09:00',
      end: '18:00',
    },
    cooldownMinutes: 5,
  },
  ui: {
    autoStart: false,
    minimizeToTray: true,
    closeToTray: true,
    startCheckingOnLaunch: true,
    logDisplayLimit: 500,
  },
  data: {
    historyRetentionDays: 30,
  },
}

/**
 * 应用常量
 */
export const APP_CONSTANTS = {
  APP_NAME: 'Network Sentinel',
  APP_VERSION: '1.0.0',
  DB_NAME: 'network-sentinel.db',
  DEFAULT_WINDOW_WIDTH: 1200,
  DEFAULT_WINDOW_HEIGHT: 800,
}
