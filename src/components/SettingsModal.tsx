import React, { useEffect } from 'react'
import { Modal, Form, InputNumber, Checkbox, Tabs } from 'antd'
import { GlobalConfig } from '../types'

interface SettingsModalProps {
  visible: boolean
  config: GlobalConfig
  onSave: (config: GlobalConfig) => void
  onCancel: () => void
}

const SettingsModal: React.FC<SettingsModalProps> = ({
  visible,
  config,
  onSave,
  onCancel,
}) => {
  const [form] = Form.useForm()

  useEffect(() => {
    if (visible) {
      form.setFieldsValue(config)
    }
  }, [visible, config, form])

  const handleOk = () => {
    form
      .validateFields()
      .then((values) => {
        onSave(values)
        form.resetFields()
      })
      .catch((info) => {
        console.log('验证失败:', info)
      })
  }

  const handleCancel = () => {
    form.resetFields()
    onCancel()
  }

  const tabItems = [
    {
      key: 'detection',
      label: '全局配置',
      children: (
        <>
          <Form.Item
            label="检测线程数"
            name={['detection', 'threadCount']}
            rules={[
              { required: true, message: '请输入检测线程数' },
              {
                type: 'number',
                min: 1,
                max: 10,
                message: '线程数范围: 1-10',
              },
            ]}
          >
            <InputNumber
              placeholder="默认: 3"
              style={{ width: '100%' }}
            />
          </Form.Item>

          <Form.Item
            label="默认检测间隔（毫秒）"
            name={['detection', 'defaultInterval']}
            rules={[
              { required: true, message: '请输入检测间隔' },
              {
                type: 'number',
                min: 100,
                max: 300000,
                message: '间隔范围: 100-300000毫秒',
              },
            ]}
          >
            <InputNumber
              placeholder="默认: 5000"
              style={{ width: '100%' }}
            />
          </Form.Item>

          <Form.Item
            label="默认超时时间（毫秒）"
            name={['detection', 'defaultTimeout']}
            rules={[
              { required: true, message: '请输入超时时间' },
              {
                type: 'number',
                min: 100,
                max: 30000,
                message: '超时范围: 100-30000毫秒',
              },
            ]}
          >
            <InputNumber
              placeholder="默认: 3000"
              style={{ width: '100%' }}
            />
          </Form.Item>
        </>
      ),
    },
    {
      key: 'alarm',
      label: '告警设置',
      children: (
        <>
          <Form.Item name={['alarm', 'soundEnabled']} valuePropName="checked">
            <Checkbox>启用声音告警</Checkbox>
          </Form.Item>

          <Form.Item
            name={['alarm', 'notificationEnabled']}
            valuePropName="checked"
          >
            <Checkbox>启用弹窗通知</Checkbox>
          </Form.Item>

          <Form.Item
            label="通知显示时长（秒）"
            name={['alarm', 'notificationDuration']}
            rules={[
              { required: true, message: '请输入显示时长' },
              {
                type: 'number',
                min: 1,
                max: 60,
                message: '时长范围: 1-60秒',
              },
            ]}
          >
            <InputNumber
              placeholder="默认: 10"
              style={{ width: '100%' }}
            />
          </Form.Item>

          <Form.Item
            name={['alarm', 'recoveryNotification']}
            valuePropName="checked"
          >
            <Checkbox>恢复时通知</Checkbox>
          </Form.Item>

          <Form.Item
            label="告警冷却时间（分钟）"
            name={['alarm', 'cooldownMinutes']}
            rules={[
              { required: true, message: '请输入冷却时间' },
              {
                type: 'number',
                min: 1,
                max: 60,
                message: '冷却时间范围: 1-60分钟',
              },
            ]}
          >
            <InputNumber
              placeholder="默认: 5"
              style={{ width: '100%' }}
            />
          </Form.Item>
        </>
      ),
    },
    {
      key: 'ui',
      label: '界面设置',
      children: (
        <>
          <Form.Item name={['ui', 'autoStart']} valuePropName="checked">
            <Checkbox>开机自动启动</Checkbox>
          </Form.Item>

          <Form.Item name={['ui', 'minimizeToTray']} valuePropName="checked">
            <Checkbox>最小化到系统托盘</Checkbox>
          </Form.Item>

          <Form.Item name={['ui', 'closeToTray']} valuePropName="checked">
            <Checkbox>关闭按钮最小化到托盘（而非退出）</Checkbox>
          </Form.Item>

          <Form.Item
            name={['ui', 'startCheckingOnLaunch']}
            valuePropName="checked"
          >
            <Checkbox>启动时自动开始检测</Checkbox>
          </Form.Item>

          <Form.Item
            label="日志显示条数"
            name={['ui', 'logDisplayLimit']}
            rules={[
              { required: true, message: '请输入日志显示条数' },
              {
                type: 'number',
                min: 10,
                max: 1000,
                message: '显示条数范围: 10-1000',
              },
            ]}
          >
            <InputNumber
              placeholder="默认: 500"
              style={{ width: '100%' }}
            />
          </Form.Item>
        </>
      ),
    },
    {
      key: 'data',
      label: '数据管理',
      children: (
        <>
          <Form.Item
            label="历史记录保留（天）"
            name={['data', 'historyRetentionDays']}
            rules={[
              { required: true, message: '请输入保留天数' },
              {
                type: 'number',
                min: 1,
                max: 365,
                message: '保留天数范围: 1-365天',
              },
            ]}
          >
            <InputNumber
              placeholder="默认: 30"
              style={{ width: '100%' }}
            />
          </Form.Item>
        </>
      ),
    },
  ]

  return (
    <Modal
      title="系统设置"
      open={visible}
      onOk={handleOk}
      onCancel={handleCancel}
      width={600}
      okText="保存设置"
      cancelText="取消"
    >
      <Form form={form} layout="vertical" autoComplete="off">
        <Tabs items={tabItems} />
      </Form>
    </Modal>
  )
}

export default SettingsModal
