import React from 'react'
import { Space, Tag } from 'antd'
import { PlayCircleOutlined, PauseCircleOutlined } from '@ant-design/icons'
import { Statistics } from '../types'
import './StatusBar.css'

interface StatusBarProps {
  isRunning: boolean
  statistics: Statistics
}

const StatusBar: React.FC<StatusBarProps> = ({ isRunning, statistics }) => {
  const formatRunningTime = (milliseconds: number) => {
    const seconds = Math.floor(milliseconds / 1000)
    const minutes = Math.floor(seconds / 60)
    const hours = Math.floor(minutes / 60)

    if (hours > 0) {
      return `${hours}小时${minutes % 60}分钟`
    } else if (minutes > 0) {
      return `${minutes}分钟${seconds % 60}秒`
    } else {
      return `${seconds}秒`
    }
  }

  return (
    <div className="status-bar">
      <Space size="large">
        <Space size="small">
          {isRunning ? (
            <PlayCircleOutlined style={{ color: '#52c41a' }} />
          ) : (
            <PauseCircleOutlined style={{ color: '#8c8c8c' }} />
          )}
          <span>{isRunning ? '检测中' : '已停止'}</span>
        </Space>

        <span className="status-divider">|</span>

        <span>
          总目标数: <strong>{statistics.totalTargets}</strong> 个
        </span>

        <span>
          在线: <Tag color="success">{statistics.onlineCount}</Tag>
        </span>

        <span>
          离线: <Tag color="error">{statistics.offlineCount}</Tag>
        </span>

        <span>
          检测次数: <strong>{statistics.totalChecks}</strong> 次
        </span>

        <span>运行时长: {formatRunningTime(statistics.runningTime)}</span>
      </Space>
    </div>
  )
}

export default StatusBar
