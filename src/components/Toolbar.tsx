import React from 'react'
import { Button, Space, Tooltip } from 'antd'
import {
  SettingOutlined,
  PlusOutlined,
  PlayCircleOutlined,
  PauseCircleOutlined,
} from '@ant-design/icons'
import './Toolbar.css'

interface ToolbarProps {
  isRunning: boolean
  onAdd: () => void
  onSettings: () => void
  onToggleChecking: () => void
}

const Toolbar: React.FC<ToolbarProps> = ({
  isRunning,
  onAdd,
  onSettings,
  onToggleChecking,
}) => {
  return (
    <div className="toolbar">
      <div className="toolbar-title">Network Sentinel - 网络哨兵</div>
      <Space size="middle">
        <Tooltip title="设置">
          <Button
            icon={<SettingOutlined />}
            onClick={onSettings}
            type="text"
          />
        </Tooltip>

        <Tooltip title="添加监控目标">
          <Button icon={<PlusOutlined />} onClick={onAdd} type="primary" />
        </Tooltip>

        <Tooltip title={isRunning ? '停止检测' : '启动检测'}>
          <Button
            icon={isRunning ? <PauseCircleOutlined /> : <PlayCircleOutlined />}
            onClick={onToggleChecking}
            type={isRunning ? 'default' : 'primary'}
            danger={isRunning}
          >
            {isRunning ? '停止' : '启动'}
          </Button>
        </Tooltip>
      </Space>
    </div>
  )
}

export default Toolbar
