import React from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Form, Input, Button, Card, Typography, Select, message } from 'antd'
import { UserOutlined, LockOutlined, MailOutlined } from '@ant-design/icons'
import { useAuthStore } from '../store/authStore'

const { Title, Text } = Typography

const Register = () => {
  const navigate = useNavigate()
  const { register, isLoading } = useAuthStore()
  const [form] = Form.useForm()

  const handleSubmit = async (values) => {
    try {
      await register(values)
      message.success('注册成功')
      navigate('/')
    } catch (error) {
      message.error(error.message || '注册失败')
    }
  }

  return (
    <div style={{ maxWidth: 400, margin: '0 auto', paddingTop: 48 }}>
      <Card>
        <Title level={3} style={{ textAlign: 'center' }}>注册</Title>

        <Form
          form={form}
          layout="vertical"
          onFinish={handleSubmit}
        >
          <Form.Item
            name="username"
            rules={[
              { required: true, message: '请输入用户名' },
              { min: 3, message: '用户名至少3个字符' }
            ]}
          >
            <Input
              prefix={<UserOutlined />}
              placeholder="用户名"
              size="large"
            />
          </Form.Item>

          <Form.Item
            name="email"
            rules={[
              { required: true, message: '请输入邮箱' },
              { type: 'email', message: '请输入有效的邮箱地址' }
            ]}
          >
            <Input
              prefix={<MailOutlined />}
              placeholder="邮箱"
              size="large"
            />
          </Form.Item>

          <Form.Item
            name="password"
            rules={[
              { required: true, message: '请输入密码' },
              { min: 6, message: '密码至少6个字符' }
            ]}
          >
            <Input.Password
              prefix={<LockOutlined />}
              placeholder="密码"
              size="large"
            />
          </Form.Item>

          <Form.Item
            name="display_name"
            label="显示名称（可选）"
          >
            <Input placeholder="显示名称" size="large" />
          </Form.Item>

          <Form.Item
            name="role"
            label="角色"
            initialValue="author"
          >
            <Select size="large">
              <Select.Option value="author">作者</Select.Option>
            </Select>
          </Form.Item>

          <Form.Item>
            <Button
              type="primary"
              htmlType="submit"
              loading={isLoading}
              block
              size="large"
            >
              注册
            </Button>
          </Form.Item>

          <Text type="secondary" style={{ display: 'block', textAlign: 'center' }}>
            已有账号？<Link to="/login">立即登录</Link>
          </Text>
        </Form>
      </Card>
    </div>
  )
}

export default Register
