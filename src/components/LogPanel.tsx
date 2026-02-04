import React, { useEffect, useRef } from 'react'
import { Card, Button, Space, Empty } from 'antd'
import { ClearOutlined } from '@ant-design/icons'
import { HistoryLog } from '../types'
import './LogPanel.css'

interface LogPanelProps {
  logs: HistoryLog[]
  onClear: () => void
}

const LogPanel: React.FC<LogPanelProps> = ({ logs, onClear }) => {
  const logContainerRef = useRef<HTMLDivElement>(null)

  // 自动滚动到最新日志
  useEffect(() => {
    if (logContainerRef.current) {
      logContainerRef.current.scrollTop = 0
    }
  }, [logs])

  const getLogClassName = (eventType: string) => {
    switch (eventType) {
      case 'offline':
        return 'log-item log-offline'
      case 'online':
        return 'log-item log-online'
      case 'start':
      case 'stop':
        return 'log-item log-system'
      default:
        return 'log-item'
    }
  }

  const formatTimestamp = (timestamp: string) => {
    const date = new Date(timestamp)
    return date.toLocaleString('zh-CN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    })
  }

  return (
    <Card
      title="日志"
      className="log-panel"
      extra={
        <Space>
          <Button
            size="small"
            icon={<ClearOutlined />}
            onClick={onClear}
            disabled={logs.length === 0}
          >
            清空
          </Button>
        </Space>
      }
    >
      <div className="log-container" ref={logContainerRef}>
        {logs.length === 0 ? (
          <Empty
            description="暂无日志"
            image={Empty.PRESENTED_IMAGE_SIMPLE}
          />
        ) : (
          logs.map((log, index) => (
            <div key={`${log.id}-${log.timestamp}-${index}`} className={getLogClassName(log.eventType)}>
              <span className="log-time">{formatTimestamp(log.timestamp)}</span>
              <span className="log-message">{log.message}</span>
            </div>
          ))
        )}
      </div>
    </Card>
  )
}

export default LogPanel
