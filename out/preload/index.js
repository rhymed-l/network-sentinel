"use strict";
const electron = require("electron");
const IpcChannel = {
  // 配置相关
  GET_CONFIG: "get-config",
  UPDATE_CONFIG: "update-config",
  // 目标管理
  GET_TARGETS: "get-targets",
  ADD_TARGET: "add-target",
  UPDATE_TARGET: "update-target",
  DELETE_TARGET: "delete-target",
  TOGGLE_TARGET: "toggle-target",
  // 检测控制
  START_CHECKING: "start-checking",
  STOP_CHECKING: "stop-checking",
  IS_CHECKING: "is-checking",
  // 日志
  GET_LOGS: "get-logs",
  CLEAR_LOGS: "clear-logs",
  EXPORT_LOGS: "export-logs",
  // 统计
  GET_STATISTICS: "get-statistics",
  // 事件通知
  TARGET_STATUS_CHANGED: "target-status-changed",
  NEW_LOG: "new-log",
  STATISTICS_UPDATED: "statistics-updated"
};
electron.contextBridge.exposeInMainWorld("electronAPI", {
  // 配置相关
  getConfig: () => electron.ipcRenderer.invoke(IpcChannel.GET_CONFIG),
  updateConfig: (config) => electron.ipcRenderer.invoke(IpcChannel.UPDATE_CONFIG, config),
  // 目标管理
  getTargets: () => electron.ipcRenderer.invoke(IpcChannel.GET_TARGETS),
  addTarget: (target) => electron.ipcRenderer.invoke(IpcChannel.ADD_TARGET, target),
  updateTarget: (target) => electron.ipcRenderer.invoke(IpcChannel.UPDATE_TARGET, target),
  deleteTarget: (id) => electron.ipcRenderer.invoke(IpcChannel.DELETE_TARGET, id),
  toggleTarget: (id, enabled) => electron.ipcRenderer.invoke(IpcChannel.TOGGLE_TARGET, id, enabled),
  // 检测控制
  startChecking: () => electron.ipcRenderer.invoke(IpcChannel.START_CHECKING),
  stopChecking: () => electron.ipcRenderer.invoke(IpcChannel.STOP_CHECKING),
  isChecking: () => electron.ipcRenderer.invoke(IpcChannel.IS_CHECKING),
  // 日志
  getLogs: (limit) => electron.ipcRenderer.invoke(IpcChannel.GET_LOGS, limit),
  clearLogs: () => electron.ipcRenderer.invoke(IpcChannel.CLEAR_LOGS),
  exportLogs: (format) => electron.ipcRenderer.invoke(IpcChannel.EXPORT_LOGS, format),
  // 统计
  getStatistics: () => electron.ipcRenderer.invoke(IpcChannel.GET_STATISTICS),
  // 事件监听
  onTargetStatusChanged: (callback) => {
    electron.ipcRenderer.on(IpcChannel.TARGET_STATUS_CHANGED, (_event, target) => callback(target));
  },
  onNewLog: (callback) => {
    electron.ipcRenderer.on(IpcChannel.NEW_LOG, (_event, log) => callback(log));
  },
  onStatisticsUpdated: (callback) => {
    electron.ipcRenderer.on(IpcChannel.STATISTICS_UPDATED, (_event, stats) => callback(stats));
  },
  onPlayAlarmSound: (callback) => {
    electron.ipcRenderer.on("play-alarm-sound", () => callback());
  },
  // 移除监听
  removeListener: (channel, callback) => {
    electron.ipcRenderer.removeListener(channel, callback);
  }
});
