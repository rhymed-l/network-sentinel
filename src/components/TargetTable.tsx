import React from 'react'
import { Table, Tag, Button, Space, Popconfirm, Empty, Switch } from 'antd'
import { EditOutlined, DeleteOutlined } from '@ant-design/icons'
import type { ColumnsType } from 'antd/es/table'
import { MonitorTarget } from '../types'
import './TargetTable.css'

interface TargetTableProps {
  targets: MonitorTarget[]
  onEdit: (target: MonitorTarget) => void
  onDelete: (id: string) => void
  onToggle: (id: string, enabled: boolean) => void
}

const TargetTable: React.FC<TargetTableProps> = ({
  targets,
  onEdit,
  onDelete,
  onToggle,
}) => {
  const columns: ColumnsType<MonitorTarget> = [
    {
      title: '启用',
      dataIndex: 'enabled',
      key: 'enabled',
      width: 70,
      render: (enabled: boolean, record) => (
        <Switch
          checked={enabled}
          onChange={(checked) => onToggle(record.id, checked)}
          size="small"
        />
      ),
    },
    {
      title: '主机名',
      dataIndex: 'name',
      key: 'name',
      width: 120,
    },
    {
      title: 'IP/域名',
      dataIndex: 'address',
      key: 'address',
      width: 180,
    },
    {
      title: '延迟(ms)',
      dataIndex: 'currentLatency',
      key: 'currentLatency',
      width: 100,
      render: (latency: number | null) =>
        latency != null ? `${latency}ms` : '-',
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: 100,
      render: (status: string) => {
        const colorMap: Record<string, string> = {
          online: 'success',
          offline: 'error',
          checking: 'processing',
          unknown: 'default',
        }
        const textMap: Record<string, string> = {
          online: '在线',
          offline: '离线',
          checking: '检测中',
          unknown: '未知',
        }
        return <Tag color={colorMap[status]}>{textMap[status]}</Tag>
      },
    },
    {
      title: '平均延迟',
      dataIndex: 'avgLatency',
      key: 'avgLatency',
      width: 100,
      render: (avg: number) => (avg > 0 ? `${avg.toFixed(0)}ms` : '-'),
    },
    {
      title: '掉线次数',
      dataIndex: 'offlineCount',
      key: 'offlineCount',
      width: 100,
    },
    {
      title: '检测类型',
      dataIndex: 'checkType',
      key: 'checkType',
      width: 100,
      render: (type: string) => (type === 'ping' ? 'Ping检测' : '端口检测'),
    },
    {
      title: '端口',
      dataIndex: 'port',
      key: 'port',
      width: 80,
      render: (port: number | null) => port || '-',
    },
    {
      title: '操作',
      key: 'action',
      width: 150,
      fixed: 'right',
      render: (_, record) => (
        <Space size="small">
          <Button
            type="link"
            size="small"
            icon={<EditOutlined />}
            onClick={() => onEdit(record)}
          >
            编辑
          </Button>
          <Popconfirm
            title="确定要删除这个监控目标吗？"
            onConfirm={() => onDelete(record.id)}
            okText="确定"
            cancelText="取消"
          >
            <Button
              type="link"
              size="small"
              danger
              icon={<DeleteOutlined />}
            >
              删除
            </Button>
          </Popconfirm>
        </Space>
      ),
    },
  ]

  return (
    <div className="target-table-wrapper">
      <Table
        columns={columns}
        dataSource={targets}
        rowKey="id"
        size="small"
        pagination={false}
        scroll={{ y: 'calc(100vh - 450px)' }}
        rowClassName={(record) =>
          record.status === 'offline' ? 'offline-row' : ''
        }
        locale={{
          emptyText: (
            <Empty
              description="暂无监控目标，点击 [添加] 按钮开始"
              image={Empty.PRESENTED_IMAGE_SIMPLE}
            />
          ),
        }}
      />
    </div>
  )
}

export default TargetTable
