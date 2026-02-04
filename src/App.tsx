import React, { useEffect, useState, useCallback } from 'react'
import { ConfigProvider, Layout, theme, Spin } from 'antd'
import zhCN from 'antd/locale/zh_CN'
import { MonitorTarget, HistoryLog, Statistics, GlobalConfig } from './types'
import Toolbar from './components/Toolbar'
import TargetTable from './components/TargetTable'
import LogPanel from './components/LogPanel'
import StatusBar from './components/StatusBar'
import TargetModal from './components/TargetModal'
import SettingsModal from './components/SettingsModal'
import './App.css'

const { Header, Content, Footer } = Layout

function App() {
  const [targets, setTargets] = useState<MonitorTarget[]>([])
  const [logs, setLogs] = useState<HistoryLog[]>([])
  const [statistics, setStatistics] = useState<Statistics>({
    totalTargets: 0,
    onlineCount: 0,
    offlineCount: 0,
    totalChecks: 0,
    runningTime: 0,
  })
  const [config, setConfig] = useState<GlobalConfig | null>(null)
  const [isRunning, setIsRunning] = useState(false)
  const [selectedTarget, setSelectedTarget] = useState<MonitorTarget | null>(null)
  const [targetModalVisible, setTargetModalVisible] = useState(false)
  const [settingsModalVisible, setSettingsModalVisible] = useState(false)
  const [isEditMode, setIsEditMode] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // 告警音频对象引用（使用 ref 而不是 state，避免异步更新问题）
  const alarmAudioRef = React.useRef<HTMLAudioElement | null>(null)

  // 初始化告警音频
  useEffect(() => {
    // 使用项目内的音频文件
    const audio = new Audio('/alarm.wav')
    audio.loop = true // 循环播放
    audio.volume = 0.8 // 设置音量
    let audioReady = false

    // 预加载音频
    audio.load()

    // 添加加载事件监听
    audio.addEventListener('canplaythrough', () => {
      console.log('✅ 告警音频加载成功')
      audioReady = true
    })

    audio.addEventListener('error', (e) => {
      console.error('❌ 告警音频加载失败:', e)
      console.error('音频路径:', audio.src)
    })

    alarmAudioRef.current = audio

    // 尝试在首次用户交互时启用音频（绕过自动播放限制）
    const enableAudio = () => {
      if (audio && !audioReady) {
        audio.play().then(() => {
          audio.pause()
          audio.currentTime = 0
          console.log('✅ 音频已通过用户交互激活')
          audioReady = true
        }).catch(() => {
          // 静默失败
        })
      }
    }

    document.addEventListener('click', enableAudio, { once: true })

    return () => {
      audio.pause()
      audio.src = ''
      document.removeEventListener('click', enableAudio)
      alarmAudioRef.current = null
    }
  }, [])

  // 播放告警声音
  const playAlarmSound = useCallback(() => {
    const alarmAudio = alarmAudioRef.current
    if (alarmAudio) {
      console.log('🔊 尝试播放告警声音...')
      alarmAudio.currentTime = 0
      const playPromise = alarmAudio.play()

      if (playPromise !== undefined) {
        playPromise
          .then(() => {
            console.log('✅ 告警声音播放成功')
          })
          .catch(err => {
            console.error('❌ 播放告警声音失败:', err)
            console.error('错误详情:', err.name, err.message)

            // 如果是因为用户交互限制，尝试在下一次用户交互时播放
            if (err.name === 'NotAllowedError') {
              console.warn('⚠️ 浏览器阻止了自动播放，需要用户交互后才能播放')
            }
          })
      }
    } else {
      console.error('❌ 告警音频对象未初始化')
    }
  }, [])

  // 停止告警声音
  const stopAlarmSound = useCallback(() => {
    const alarmAudio = alarmAudioRef.current
    if (alarmAudio) {
      alarmAudio.pause()
      alarmAudio.currentTime = 0
    }
  }, [])

  // 加载初始数据
  useEffect(() => {
    const init = async () => {
      try {
        // 检查 electronAPI 是否可用
        if (!window.electronAPI) {
          throw new Error('Electron API 未加载，请确保 preload 脚本正确配置')
        }

        // 并行加载所有数据
        await Promise.all([
          loadTargets(),
          loadLogs(),
          loadConfig(),
          loadStatistics(),
          loadCheckingStatus(),
        ])

        // 监听事件
        window.electronAPI.onTargetStatusChanged(handleTargetStatusChanged)
        window.electronAPI.onNewLog(handleNewLog)
        window.electronAPI.onStatisticsUpdated(handleStatisticsUpdated)
        window.electronAPI.onPlayAlarmSound(playAlarmSound)
        window.electronAPI.onStopAlarmSound(stopAlarmSound)
        window.electronAPI.onCheckingStatusChanged(handleCheckingStatusChanged)

        setLoading(false)
      } catch (err) {
        console.error('初始化失败:', err)
        setError(err instanceof Error ? err.message : '初始化失败')
        setLoading(false)
      }
    }

    init()

    return () => {
      // 清理事件监听
      // TODO: 实现清理逻辑
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // 加载目标列表
  const loadTargets = async () => {
    try {
      const data = await window.electronAPI.getTargets()
      setTargets(data || [])
    } catch (err) {
      console.error('加载目标列表失败:', err)
    }
  }

  // 加载日志
  const loadLogs = async () => {
    try {
      const data = await window.electronAPI.getLogs()
      setLogs(data || [])
    } catch (err) {
      console.error('加载日志失败:', err)
    }
  }

  // 加载配置
  const loadConfig = async () => {
    try {
      const data = await window.electronAPI.getConfig()
      setConfig(data)
    } catch (err) {
      console.error('加载配置失败:', err)
    }
  }

  // 加载统计信息
  const loadStatistics = async () => {
    try {
      const data = await window.electronAPI.getStatistics()
      if (data) {
        setStatistics(data)
      }
    } catch (err) {
      console.error('加载统计信息失败:', err)
    }
  }

  // 加载检测运行状态
  const loadCheckingStatus = async () => {
    try {
      const status = await window.electronAPI.isChecking()
      setIsRunning(status)
    } catch (err) {
      console.error('加载检测状态失败:', err)
    }
  }

  // 处理目标状态变化
  const handleTargetStatusChanged = useCallback((target: MonitorTarget) => {
    setTargets((prev) =>
      prev.map((t) => (t.id === target.id ? target : t))
    )
  }, [])

  // 处理新日志
  const handleNewLog = useCallback((log: HistoryLog) => {
    setLogs((prev) => [log, ...prev].slice(0, 500))
  }, [])

  // 处理统计信息更新
  const handleStatisticsUpdated = useCallback((stats: Statistics) => {
    setStatistics(stats)
  }, [])

  // 处理检测状态变化
  const handleCheckingStatusChanged = useCallback((isRunning: boolean) => {
    setIsRunning(isRunning)
  }, [])

  // 添加目标
  const handleAddTarget = () => {
    setSelectedTarget(null)
    setIsEditMode(false)
    setTargetModalVisible(true)
  }

  // 编辑目标
  const handleEditTarget = (target: MonitorTarget) => {
    setSelectedTarget(target)
    setIsEditMode(true)
    setTargetModalVisible(true)
  }

  // 删除目标
  const handleDeleteTarget = async (id: string) => {
    try {
      await window.electronAPI.deleteTarget(id)
      await loadTargets()
    } catch (err) {
      console.error('删除目标失败:', err)
    }
  }

  // 切换目标启用状态
  const handleToggleTarget = async (id: string, enabled: boolean) => {
    try {
      await window.electronAPI.toggleTarget(id, enabled)
      await loadTargets()
    } catch (err) {
      console.error('切换目标状态失败:', err)
    }
  }

  // 启动/停止检测
  const handleToggleChecking = async () => {
    try {
      if (isRunning) {
        await window.electronAPI.stopChecking()
        setIsRunning(false)
      } else {
        await window.electronAPI.startChecking()
        setIsRunning(true)
      }
    } catch (err) {
      console.error('切换检测状态失败:', err)
    }
  }

  // 保存目标
  const handleSaveTarget = async (target: Partial<MonitorTarget>) => {
    try {
      if (isEditMode && selectedTarget) {
        await window.electronAPI.updateTarget({ ...selectedTarget, ...target })
      } else {
        await window.electronAPI.addTarget(target)
      }
      await loadTargets()
      setTargetModalVisible(false)
    } catch (err) {
      console.error('保存目标失败:', err)
    }
  }

  // 保存设置
  const handleSaveSettings = async (newConfig: GlobalConfig) => {
    try {
      await window.electronAPI.updateConfig(newConfig)
      setConfig(newConfig)
      setSettingsModalVisible(false)
    } catch (err) {
      console.error('保存设置失败:', err)
    }
  }

  // 清空日志
  const handleClearLogs = async () => {
    try {
      await window.electronAPI.clearLogs()
      setLogs([])
    } catch (err) {
      console.error('清空日志失败:', err)
    }
  }

  // 如果正在加载，显示加载状态
  if (loading) {
    return (
      <div style={{
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        height: '100vh',
        flexDirection: 'column',
        gap: '16px'
      }}>
        <Spin size="large" />
        <div>正在加载...</div>
      </div>
    )
  }

  // 如果有错误，显示错误信息
  if (error) {
    return (
      <div style={{
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        height: '100vh',
        flexDirection: 'column',
        gap: '16px',
        padding: '20px'
      }}>
        <div style={{ fontSize: '24px', color: '#ff4d4f' }}>❌ 加载失败</div>
        <div style={{ color: '#666' }}>{error}</div>
        <button onClick={() => window.location.reload()}>重新加载</button>
      </div>
    )
  }

  return (
    <ConfigProvider
      locale={zhCN}
      theme={{
        algorithm: theme.defaultAlgorithm,
      }}
    >
      <Layout className="app-layout">
        <Header className="app-header">
          <Toolbar
            isRunning={isRunning}
            onAdd={handleAddTarget}
            onSettings={() => setSettingsModalVisible(true)}
            onToggleChecking={handleToggleChecking}
          />
        </Header>

        <Content className="app-content">
          <div className="content-wrapper">
            <TargetTable
              targets={targets}
              onEdit={handleEditTarget}
              onDelete={handleDeleteTarget}
              onToggle={handleToggleTarget}
            />
            <LogPanel logs={logs} onClear={handleClearLogs} />
          </div>
        </Content>

        <Footer className="app-footer">
          <StatusBar isRunning={isRunning} statistics={statistics} />
        </Footer>

        {/* 添加/编辑目标对话框 */}
        <TargetModal
          visible={targetModalVisible}
          target={selectedTarget}
          config={config}
          isEditMode={isEditMode}
          onSave={handleSaveTarget}
          onCancel={() => setTargetModalVisible(false)}
        />

        {/* 设置对话框 */}
        {config && (
          <SettingsModal
            visible={settingsModalVisible}
            config={config}
            onSave={handleSaveSettings}
            onCancel={() => setSettingsModalVisible(false)}
          />
        )}
      </Layout>
    </ConfigProvider>
  )
}

export default App
