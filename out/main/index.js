"use strict";
const electron = require("electron");
const path = require("path");
const uuid = require("uuid");
const fs = require("fs");
const events = require("events");
const net = require("net");
const child_process = require("child_process");
const util = require("util");
function _interopNamespaceDefault(e) {
  const n = Object.create(null, { [Symbol.toStringTag]: { value: "Module" } });
  if (e) {
    for (const k in e) {
      if (k !== "default") {
        const d = Object.getOwnPropertyDescriptor(e, k);
        Object.defineProperty(n, k, d.get ? d : {
          enumerable: true,
          get: () => e[k]
        });
      }
    }
  }
  n.default = e;
  return Object.freeze(n);
}
const net__namespace = /* @__PURE__ */ _interopNamespaceDefault(net);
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
const DEFAULT_CONFIG = {
  detection: {
    threadCount: 3,
    defaultInterval: 5,
    defaultTimeout: 3
  },
  alarm: {
    soundEnabled: true,
    soundVolume: 80,
    soundFile: "default_alarm.wav",
    notificationEnabled: true,
    notificationColor: "#FF0000",
    notificationDuration: 10,
    recoveryNotification: false,
    workingHoursOnly: false,
    workingHours: {
      start: "09:00",
      end: "18:00"
    },
    cooldownMinutes: 5
  },
  ui: {
    autoStart: false,
    minimizeToTray: true,
    closeToTray: true,
    startCheckingOnLaunch: true,
    logDisplayLimit: 500
  },
  data: {
    historyRetentionDays: 30
  }
};
class Database {
  data = {
    targets: [],
    logs: [],
    config: DEFAULT_CONFIG
  };
  dbPath;
  saveTimer = null;
  logIdCounter = 0;
  constructor(dbPath) {
    this.dbPath = dbPath.replace(/\.db$/, ".json");
  }
  /**
   * 初始化数据库
   */
  async initialize() {
    try {
      const fileContent = await fs.promises.readFile(this.dbPath, "utf-8");
      this.data = JSON.parse(fileContent);
      this.data.logs = [];
      this.logIdCounter = 0;
      this.data.targets = this.data.targets.map((target) => ({
        ...target,
        status: "unknown",
        currentLatency: null,
        avgLatency: 0,
        lastCheckTime: null,
        offlineCount: 0
      }));
      await this.save();
    } catch (error) {
      this.data = {
        targets: [],
        logs: [],
        config: DEFAULT_CONFIG
      };
      this.logIdCounter = 0;
      await this.save();
    }
  }
  /**
   * 保存数据到文件（防抖）
   */
  async save() {
    if (this.saveTimer) {
      clearTimeout(this.saveTimer);
    }
    this.saveTimer = setTimeout(async () => {
      try {
        const dir = path.dirname(this.dbPath);
        await fs.promises.mkdir(dir, { recursive: true });
        const dataToSave = {
          ...this.data,
          logs: []
        };
        await fs.promises.writeFile(this.dbPath, JSON.stringify(dataToSave, null, 2), "utf-8");
      } catch (error) {
        console.error("Failed to save database:", error);
      }
    }, 500);
  }
  /**
   * 获取全局配置
   */
  getConfig() {
    return this.data.config;
  }
  /**
   * 更新全局配置
   */
  updateConfig(config) {
    this.data.config = config;
    this.save();
  }
  /**
   * 获取所有监控目标
   */
  getTargets() {
    return [...this.data.targets];
  }
  /**
   * 根据ID获取目标
   */
  getTargetById(id) {
    return this.data.targets.find((t) => t.id === id) || null;
  }
  /**
   * 添加监控目标
   */
  addTarget(target) {
    const newTarget = {
      ...target,
      id: uuid.v4(),
      createdAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    this.data.targets.push(newTarget);
    this.save();
    return newTarget;
  }
  /**
   * 更新监控目标
   */
  updateTarget(target) {
    const index = this.data.targets.findIndex((t) => t.id === target.id);
    if (index !== -1) {
      this.data.targets[index] = target;
      this.save();
    }
  }
  /**
   * 删除监控目标
   */
  deleteTarget(id) {
    this.data.targets = this.data.targets.filter((t) => t.id !== id);
    this.save();
  }
  /**
   * 切换目标启用状态
   */
  toggleTarget(id, enabled) {
    const target = this.data.targets.find((t) => t.id === id);
    if (target) {
      target.enabled = enabled;
      if (!enabled) {
        target.status = "unknown";
        target.currentLatency = null;
        target.avgLatency = 0;
        target.lastCheckTime = null;
      }
      this.save();
    }
  }
  /**
   * 添加日志
   */
  addLog(log) {
    this.logIdCounter++;
    const newLog = {
      ...log,
      id: this.logIdCounter
    };
    this.data.logs.unshift(newLog);
    if (this.data.logs.length > 1e4) {
      this.data.logs = this.data.logs.slice(0, 5e3);
    }
  }
  /**
   * 获取日志
   */
  getLogs(limit = 500) {
    return this.data.logs.slice(0, limit);
  }
  /**
   * 清空日志
   */
  clearLogs() {
    this.data.logs = [];
    this.logIdCounter = 0;
  }
  /**
   * 清理旧日志
   */
  cleanOldLogs(days) {
    const cutoffDate = /* @__PURE__ */ new Date();
    cutoffDate.setDate(cutoffDate.getDate() - days);
    const cutoffISO = cutoffDate.toISOString();
    this.data.logs = this.data.logs.filter((log) => log.timestamp >= cutoffISO);
  }
  /**
   * 关闭数据库连接
   */
  close() {
    if (this.saveTimer) {
      clearTimeout(this.saveTimer);
      this.saveTimer = null;
    }
    try {
      const dir = path.dirname(this.dbPath);
      require("fs").mkdirSync(dir, { recursive: true });
      const dataToSave = {
        ...this.data,
        logs: []
      };
      require("fs").writeFileSync(this.dbPath, JSON.stringify(dataToSave, null, 2), "utf-8");
    } catch (error) {
      console.error("Failed to save database on close:", error);
    }
  }
}
const execAsync = util.promisify(child_process.exec);
class DetectionEngine extends events.EventEmitter {
  database;
  configManager;
  targets = /* @__PURE__ */ new Map();
  timers = /* @__PURE__ */ new Map();
  checking = /* @__PURE__ */ new Map();
  // 检测锁，防止并发检测
  activeCheckCount = 0;
  // 当前正在进行的检测数量
  running = false;
  statistics = {
    totalTargets: 0,
    onlineCount: 0,
    offlineCount: 0,
    totalChecks: 0,
    runningTime: 0
  };
  startTime = 0;
  accumulatedTime = 0;
  // 累积的运行时长（包括之前的运行时间）
  statisticsTimer = null;
  // 统计更新定时器
  constructor(database2, configManager2) {
    super();
    this.database = database2;
    this.configManager = configManager2;
  }
  /**
   * 启动检测
   */
  async start(targets) {
    if (this.running) return;
    this.running = true;
    this.startTime = Date.now();
    this.targets.clear();
    this.timers.clear();
    this.checking.clear();
    this.activeCheckCount = 0;
    targets.forEach((target) => {
      if (target.enabled) {
        this.addTarget(target);
      }
    });
    this.statisticsTimer = setInterval(() => {
      this.emit("statistics-updated", this.getStatistics());
    }, 1e3);
    const config = this.configManager.getConfig();
    this.addLog({
      targetId: "system",
      targetName: "系统",
      targetAddress: "",
      eventType: "start",
      latency: null,
      timestamp: (/* @__PURE__ */ new Date()).toISOString(),
      message: `检测服务启动 (目标数: ${this.targets.size}, 并发数: ${this.getEffectiveThreadCount()}, 默认间隔: ${config.detection.defaultInterval}秒, 默认超时: ${config.detection.defaultTimeout}秒)`
    });
    this.emit("statistics-updated", this.getStatistics());
  }
  /**
   * 停止检测
   */
  async stop() {
    if (!this.running) return;
    this.accumulatedTime += Date.now() - this.startTime;
    this.running = false;
    if (this.statisticsTimer) {
      clearInterval(this.statisticsTimer);
      this.statisticsTimer = null;
    }
    this.timers.forEach((timer) => clearTimeout(timer));
    this.timers.clear();
    this.checking.clear();
    this.activeCheckCount = 0;
    this.addLog({
      targetId: "system",
      targetName: "系统",
      targetAddress: "",
      eventType: "stop",
      latency: null,
      timestamp: (/* @__PURE__ */ new Date()).toISOString(),
      message: "检测服务停止"
    });
    this.emit("statistics-updated", this.getStatistics());
  }
  /**
   * 添加目标到检测引擎
   */
  addTarget(target) {
    if (!this.running) return;
    this.targets.set(target.id, target);
    this.scheduleCheck(target);
    this.updateStatistics();
  }
  /**
   * 获取目标的有效检测间隔（考虑全局配置）
   */
  getEffectiveInterval(target) {
    if (target.useGlobalConfig) {
      const config = this.configManager.getConfig();
      return config.detection.defaultInterval;
    }
    return target.interval;
  }
  /**
   * 获取目标的有效超时时间（考虑全局配置）
   */
  getEffectiveTimeout(target) {
    if (target.useGlobalConfig) {
      const config = this.configManager.getConfig();
      return config.detection.defaultTimeout;
    }
    return target.timeout;
  }
  /**
   * 调度检测（检测完成后再等待间隔）
   */
  async scheduleCheck(target) {
    if (!this.running || !this.targets.has(target.id)) {
      return;
    }
    await this.checkTarget(target);
    const interval = this.getEffectiveInterval(target);
    const timer = setTimeout(() => {
      this.scheduleCheck(target);
    }, interval * 1e3);
    this.timers.set(target.id, timer);
  }
  /**
   * 更新目标
   */
  updateTarget(target) {
    if (!this.running) return;
    this.removeTarget(target.id);
    this.addTarget(target);
  }
  /**
   * 移除目标
   */
  removeTarget(id) {
    const timer = this.timers.get(id);
    if (timer) {
      clearTimeout(timer);
      this.timers.delete(id);
    }
    this.targets.delete(id);
    this.checking.delete(id);
    this.updateStatistics();
  }
  /**
   * 获取有效的并发数（不能超过目标数量）
   */
  getEffectiveThreadCount() {
    const config = this.configManager.getConfig();
    const targetCount = this.targets.size;
    return Math.min(config.detection.threadCount, targetCount);
  }
  /**
   * 检测目标
   */
  async checkTarget(target) {
    if (this.checking.get(target.id)) {
      return;
    }
    const maxConcurrent = this.getEffectiveThreadCount();
    if (this.activeCheckCount >= maxConcurrent) {
      return;
    }
    this.checking.set(target.id, true);
    this.activeCheckCount++;
    try {
      const previousStatus = target.status;
      target.status = "checking";
      this.targets.set(target.id, target);
      let result;
      const timeout = this.getEffectiveTimeout(target);
      if (target.checkType === "ping") {
        result = await this.pingCheck(target.address, timeout);
      } else {
        result = await this.portCheck(target.address, target.port, timeout);
      }
      if (!result.success) {
        await new Promise((resolve) => setTimeout(resolve, 500));
        if (target.checkType === "ping") {
          result = await this.pingCheck(target.address, timeout);
        } else {
          result = await this.portCheck(target.address, target.port, timeout);
        }
      }
      target.status = result.success ? "online" : "offline";
      target.currentLatency = result.latency;
      target.lastCheckTime = (/* @__PURE__ */ new Date()).toISOString();
      if (result.success && result.latency) {
        if (target.avgLatency === 0) {
          target.avgLatency = result.latency;
        } else {
          target.avgLatency = target.avgLatency * 0.7 + result.latency * 0.3;
        }
      }
      if (previousStatus !== "offline" && target.status === "offline") {
        target.offlineCount++;
        this.addLog({
          targetId: target.id,
          targetName: target.name,
          targetAddress: target.address,
          eventType: "offline",
          latency: null,
          timestamp: target.lastCheckTime,
          message: `[${target.name}].${target.address} 已掉线`
        });
      }
      if (previousStatus === "offline" && target.status === "online") {
        this.addLog({
          targetId: target.id,
          targetName: target.name,
          targetAddress: target.address,
          eventType: "online",
          latency: result.latency,
          timestamp: target.lastCheckTime,
          message: `[${target.name}].${target.address} 恢复在线`
        });
      }
      this.database.updateTarget(target);
      this.targets.set(target.id, target);
      if (previousStatus !== target.status) {
        this.emit("status-changed", target);
      }
      this.statistics.totalChecks++;
      this.updateStatistics();
    } finally {
      this.checking.delete(target.id);
      if (this.activeCheckCount > 0) {
        this.activeCheckCount--;
      }
    }
  }
  /**
   * Ping 检测（使用系统 ping 命令）
   */
  async pingCheck(host, timeout) {
    try {
      const startTime = Date.now();
      const command = process.platform === "win32" ? `ping -n 1 -w ${timeout * 1e3} ${host}` : `ping -c 1 -W ${timeout} ${host}`;
      const { stdout } = await execAsync(command);
      const latency = Date.now() - startTime;
      if (stdout.includes("TTL=") || stdout.includes("ttl=")) {
        const match = stdout.match(/时间[=<](\d+)ms|time[=<](\d+)ms/i);
        const extractedLatency = match ? parseInt(match[1] || match[2]) : latency;
        return { success: true, latency: extractedLatency };
      } else {
        return { success: false, latency: null, error: "Host unreachable" };
      }
    } catch (error) {
      return { success: false, latency: null, error: error.message };
    }
  }
  /**
   * 端口检测
   */
  portCheck(host, port, timeout) {
    return new Promise((resolve) => {
      const startTime = Date.now();
      const socket = new net__namespace.Socket();
      const onConnect = () => {
        const latency = Date.now() - startTime;
        socket.destroy();
        resolve({ success: true, latency });
      };
      const onError = (error) => {
        socket.destroy();
        resolve({ success: false, latency: null, error: error.message });
      };
      const onTimeout = () => {
        socket.destroy();
        resolve({ success: false, latency: null, error: "Timeout" });
      };
      socket.setTimeout(timeout * 1e3);
      socket.once("connect", onConnect);
      socket.once("error", onError);
      socket.once("timeout", onTimeout);
      socket.connect(port, host);
    });
  }
  /**
   * 添加日志
   */
  addLog(log) {
    this.database.addLog(log);
    this.emit("new-log", log);
  }
  /**
   * 更新统计信息
   */
  updateStatistics() {
    let onlineCount = 0;
    let offlineCount = 0;
    this.targets.forEach((target) => {
      if (target.status === "online") {
        onlineCount++;
      } else if (target.status === "offline") {
        offlineCount++;
      }
    });
    const currentRunningTime = this.running ? this.accumulatedTime + (Date.now() - this.startTime) : this.accumulatedTime;
    this.statistics = {
      totalTargets: this.targets.size,
      onlineCount,
      offlineCount,
      totalChecks: this.statistics.totalChecks,
      runningTime: currentRunningTime
    };
    this.emit("statistics-updated", this.statistics);
  }
  /**
   * 获取统计信息
   */
  getStatistics() {
    const currentRunningTime = this.running ? this.accumulatedTime + (Date.now() - this.startTime) : this.accumulatedTime;
    return {
      ...this.statistics,
      runningTime: currentRunningTime
    };
  }
  /**
   * 是否正在运行
   */
  isRunning() {
    return this.running;
  }
}
class ConfigManager {
  database;
  config = null;
  constructor(database2) {
    this.database = database2;
  }
  /**
   * 初始化配置
   */
  async initialize() {
    this.config = this.database.getConfig();
  }
  /**
   * 获取配置
   */
  getConfig() {
    if (!this.config) {
      this.config = this.database.getConfig();
    }
    return this.config;
  }
  /**
   * 更新配置
   */
  async updateConfig(config) {
    this.config = config;
    this.database.updateConfig(config);
  }
  /**
   * 获取特定配置项
   */
  get(key) {
    return this.getConfig()[key];
  }
}
if (process.platform === "win32") {
  if (process.stdout.setEncoding) {
    process.stdout.setEncoding("utf8");
  }
  if (process.stderr.setEncoding) {
    process.stderr.setEncoding("utf8");
  }
}
let mainWindow = null;
let database = null;
let detectionEngine = null;
let configManager = null;
let currentNotification = null;
let offlineTargets = /* @__PURE__ */ new Set();
function createWindow() {
  mainWindow = new electron.BrowserWindow({
    width: 1200,
    height: 800,
    webPreferences: {
      preload: path.join(__dirname, "../preload/index.js"),
      nodeIntegration: false,
      contextIsolation: true
    },
    title: "Network Sentinel - 网络哨兵"
  });
  if (process.env.NODE_ENV === "development" || !electron.app.isPackaged) {
    mainWindow.loadURL("http://localhost:5173");
    mainWindow.webContents.openDevTools();
  } else {
    mainWindow.loadFile(path.join(__dirname, "../dist/index.html"));
  }
  mainWindow.on("closed", () => {
    mainWindow = null;
  });
}
async function initializeApp() {
  const userDataPath = electron.app.getPath("userData");
  const dbPath = path.join(userDataPath, "network-sentinel.db");
  database = new Database(dbPath);
  await database.initialize();
  configManager = new ConfigManager(database);
  await configManager.initialize();
  detectionEngine = new DetectionEngine(database, configManager);
  detectionEngine.on("status-changed", (target) => {
    if (mainWindow) {
      mainWindow.webContents.send(IpcChannel.TARGET_STATUS_CHANGED, target);
    }
    if (target.status === "offline") {
      sendAlarm(target);
    } else if (target.status === "online") {
      sendRecoveryNotification(target);
    }
  });
  detectionEngine.on("new-log", (log) => {
    if (mainWindow) {
      mainWindow.webContents.send(IpcChannel.NEW_LOG, log);
    }
  });
  detectionEngine.on("statistics-updated", (stats) => {
    if (mainWindow) {
      mainWindow.webContents.send(IpcChannel.STATISTICS_UPDATED, stats);
    }
  });
}
function playAlarmSound() {
  if (!mainWindow) return;
  mainWindow.webContents.send("play-alarm-sound");
}
function sendAlarm(target) {
  if (!configManager) return;
  const config = configManager.getConfig();
  offlineTargets.add(target.id);
  if (config.alarm.soundEnabled) {
    playAlarmSound();
  }
  if (config.alarm.notificationEnabled) {
    if (currentNotification) {
      currentNotification.close();
    }
    const offlineCount = offlineTargets.size;
    let body;
    if (offlineCount === 1) {
      body = `[${target.name}] ${target.address} 已掉线`;
    } else {
      body = `[${target.name}] ${target.address} 已掉线
（共 ${offlineCount} 个目标离线）`;
    }
    currentNotification = new electron.Notification({
      title: "⚠️ Network Sentinel 告警",
      body,
      urgency: "critical",
      timeoutType: "never"
      // 常驻通知，需要用户手动关闭
    });
    currentNotification.show();
  }
}
function sendRecoveryNotification(target) {
  if (!configManager) return;
  const config = configManager.getConfig();
  offlineTargets.delete(target.id);
  if (config.alarm.notificationEnabled && config.alarm.recoveryNotification) {
    if (currentNotification && offlineTargets.size === 0) {
      currentNotification.close();
      currentNotification = null;
    }
    const recoveryNotification = new electron.Notification({
      title: "✅ Network Sentinel 恢复",
      body: `[${target.name}] ${target.address} 已恢复在线`,
      urgency: "normal"
    });
    recoveryNotification.show();
  } else if (offlineTargets.size === 0 && currentNotification) {
    currentNotification.close();
    currentNotification = null;
  }
}
function setupIpcHandlers() {
  electron.ipcMain.handle(IpcChannel.GET_CONFIG, async () => {
    return configManager?.getConfig();
  });
  electron.ipcMain.handle(IpcChannel.UPDATE_CONFIG, async (_event, config) => {
    await configManager?.updateConfig(config);
  });
  electron.ipcMain.handle(IpcChannel.GET_TARGETS, async () => {
    return database?.getTargets();
  });
  electron.ipcMain.handle(IpcChannel.ADD_TARGET, async (_event, target) => {
    const newTarget = await database?.addTarget(target);
    if (detectionEngine?.isRunning()) {
      detectionEngine?.addTarget(newTarget);
    }
    return newTarget;
  });
  electron.ipcMain.handle(IpcChannel.UPDATE_TARGET, async (_event, target) => {
    await database?.updateTarget(target);
    if (detectionEngine?.isRunning()) {
      detectionEngine?.updateTarget(target);
    }
  });
  electron.ipcMain.handle(IpcChannel.DELETE_TARGET, async (_event, id) => {
    await database?.deleteTarget(id);
    if (detectionEngine?.isRunning()) {
      detectionEngine?.removeTarget(id);
    }
  });
  electron.ipcMain.handle(IpcChannel.TOGGLE_TARGET, async (_event, id, enabled) => {
    await database?.toggleTarget(id, enabled);
    const updatedTarget = database?.getTargetById(id);
    if (detectionEngine?.isRunning()) {
      if (enabled) {
        if (updatedTarget) {
          detectionEngine?.addTarget(updatedTarget);
        }
      } else {
        detectionEngine?.removeTarget(id);
      }
    }
    if (updatedTarget && mainWindow) {
      mainWindow.webContents.send(IpcChannel.TARGET_STATUS_CHANGED, updatedTarget);
    }
  });
  electron.ipcMain.handle(IpcChannel.START_CHECKING, async () => {
    const targets = await database?.getTargets();
    if (targets) {
      await detectionEngine?.start(targets.filter((t) => t.enabled));
    }
  });
  electron.ipcMain.handle(IpcChannel.STOP_CHECKING, async () => {
    await detectionEngine?.stop();
  });
  electron.ipcMain.handle(IpcChannel.IS_CHECKING, async () => {
    return detectionEngine?.isRunning() || false;
  });
  electron.ipcMain.handle(IpcChannel.GET_LOGS, async (_event, limit) => {
    return database?.getLogs(limit);
  });
  electron.ipcMain.handle(IpcChannel.CLEAR_LOGS, async () => {
    await database?.clearLogs();
  });
  electron.ipcMain.handle(IpcChannel.EXPORT_LOGS, async (_event, format) => {
    return "";
  });
  electron.ipcMain.handle(IpcChannel.GET_STATISTICS, async () => {
    const stats = detectionEngine?.getStatistics();
    if (!stats || !database) return stats;
    const allTargets = database.getTargets();
    const enabledTargets = allTargets.filter((t) => t.enabled);
    return {
      ...stats,
      totalTargets: enabledTargets.length
    };
  });
}
electron.app.whenReady().then(async () => {
  await initializeApp();
  createWindow();
  setupIpcHandlers();
  if (configManager && database && detectionEngine) {
    const config = configManager.getConfig();
    if (config.ui.startCheckingOnLaunch) {
      setTimeout(async () => {
        const targets = database.getTargets();
        const enabledTargets = targets.filter((t) => t.enabled);
        if (enabledTargets.length > 0) {
          await detectionEngine.start(enabledTargets);
          console.log("✅ [系统] 启动时自动开始检测");
        }
      }, 1e3);
    }
  }
  electron.app.on("activate", () => {
    if (electron.BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});
electron.app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    detectionEngine?.stop();
    database?.close();
    electron.app.quit();
  }
});
electron.app.on("before-quit", () => {
  detectionEngine?.stop();
  database?.close();
});
