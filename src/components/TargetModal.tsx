import React, { useEffect } from 'react'
import { Modal, Form, Input, Radio, InputNumber, Checkbox } from 'antd'
import { MonitorTarget, GlobalConfig } from '../types'

interface TargetModalProps {
  visible: boolean
  target: MonitorTarget | null
  config: GlobalConfig | null
  isEditMode: boolean
  onSave: (target: Partial<MonitorTarget>) => void
  onCancel: () => void
}

const TargetModal: React.FC<TargetModalProps> = ({
  visible,
  target,
  config,
  isEditMode,
  onSave,
  onCancel,
}) => {
  const [form] = Form.useForm()

  useEffect(() => {
    if (visible) {
      if (isEditMode && target) {
        form.setFieldsValue(target)
      } else {
        form.resetFields()
        form.setFieldsValue({
          checkType: 'ping',
          useGlobalConfig: true,
          interval: config?.detection.defaultInterval || 5000,
          timeout: config?.detection.defaultTimeout || 3000,
          enabled: true,
          status: 'unknown',
          currentLatency: null,
          avgLatency: 0,
          offlineCount: 0,
          lastCheckTime: null,
        })
      }
    }
  }, [visible, target, isEditMode, config, form])

  const handleOk = () => {
    form
      .validateFields()
      .then((values) => {
        // 添加表单中没有的必需字段
        const targetData = {
          ...values,
          // 编辑模式保留原有状态，新建模式使用默认值
          enabled: isEditMode && target ? target.enabled : true,
          status: (isEditMode && target ? target.status : 'unknown') as const,
          currentLatency: isEditMode && target ? target.currentLatency : null,
          avgLatency: isEditMode && target ? target.avgLatency : 0,
          offlineCount: isEditMode && target ? target.offlineCount : 0,
          lastCheckTime: isEditMode && target ? target.lastCheckTime : null,
        }
        onSave(targetData)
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

  const checkType = Form.useWatch('checkType', form)
  const useGlobalConfig = Form.useWatch('useGlobalConfig', form)

  return (
    <Modal
      title={isEditMode ? '编辑监控目标' : '添加监控目标'}
      open={visible}
      onOk={handleOk}
      onCancel={handleCancel}
      width={500}
      okText="保存"
      cancelText="取消"
    >
      <Form form={form} layout="vertical" autoComplete="off">
        <Form.Item
          label="主机名/备注"
          name="name"
          rules={[{ required: true, message: '请输入主机名' }]}
        >
          <Input placeholder="例如: I1, I2, 服务器A" />
        </Form.Item>

        <Form.Item
          label="目标地址"
          name="address"
          rules={[{ required: true, message: '请输入目标地址' }]}
        >
          <Input placeholder="例如: 192.168.1.1 或 google.com" />
        </Form.Item>

        <Form.Item label="检测方式" name="checkType">
          <Radio.Group>
            <Radio value="ping">Ping 检测</Radio>
            <Radio value="port">端口检测</Radio>
          </Radio.Group>
        </Form.Item>

        {checkType === 'port' && (
          <Form.Item
            label="端口号"
            name="port"
            rules={[
              { required: true, message: '请输入端口号' },
              {
                type: 'number',
                min: 1,
                max: 65535,
                message: '端口号范围: 1-65535',
              },
            ]}
          >
            <InputNumber
              placeholder="例如: 80, 443"
              style={{ width: '100%' }}
            />
          </Form.Item>
        )}

        <Form.Item name="useGlobalConfig" valuePropName="checked">
          <Checkbox>使用全局配置</Checkbox>
        </Form.Item>

        {!useGlobalConfig && (
          <>
            <Form.Item
              label="检测间隔（毫秒）"
              name="interval"
              rules={[
                { required: true, message: '请输入检测间隔' },
                {
                  type: 'number',
                  min: 100,
                  max: 300000,
                  message: '检测间隔范围: 100-300000毫秒',
                },
              ]}
            >
              <InputNumber
                placeholder={`全局默认: ${config?.detection.defaultInterval || 5000}ms`}
                style={{ width: '100%' }}
              />
            </Form.Item>

            <Form.Item
              label="超时时间（毫秒）"
              name="timeout"
              rules={[
                { required: true, message: '请输入超时时间' },
                {
                  type: 'number',
                  min: 100,
                  max: 30000,
                  message: '超时时间范围: 100-30000毫秒',
                },
              ]}
            >
              <InputNumber
                placeholder={`全局默认: ${config?.detection.defaultTimeout || 3000}ms`}
                style={{ width: '100%' }}
              />
            </Form.Item>
          </>
        )}
      </Form>
    </Modal>
  )
}

export default TargetModal
