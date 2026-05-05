import React, { useState } from 'react'
import { Card, Form, Input, Button, Avatar, Typography, message, Upload } from 'antd'
import { UserOutlined, UploadOutlined } from '@ant-design/icons'
import { useAuthStore } from '../store/authStore'

const { Title, Text } = Typography

const Profile = () => {
  const { user, updateProfile } = useAuthStore()
  const [form] = Form.useForm()
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (values) => {
    setLoading(true)
    try {
      await updateProfile(values)
      message.success('个人资料更新成功')
    } catch (error) {
      message.error(error.message || '更新失败')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{ maxWidth: 600, margin: '0 auto' }}>
      <Card>
        <Title level={4}>个人资料</Title>

        <div style={{ textAlign: 'center', marginBottom: 24 }}>
          <Avatar
            src={user?.avatar_url}
            icon={<UserOutlined />}
            size={100}
          />
          <div style={{ marginTop: 8 }}>
            <Text strong>{user?.display_name || user?.username}</Text>
            <br />
            <Text type="secondary">@{user?.username}</Text>
            <br />
            <Text type="secondary" style={{ textTransform: 'capitalize' }}>
              {user?.role === 'admin' ? '管理员' : '作者'}
            </Text>
          </div>
        </div>

        <Form
          form={form}
          layout="vertical"
          initialValues={{
            display_name: user?.display_name,
            bio: user?.bio,
            avatar_url: user?.avatar_url
          }}
          onFinish={handleSubmit}
        >
          <Form.Item
            name="display_name"
            label="显示名称"
          >
            <Input placeholder="请输入显示名称" />
          </Form.Item>

          <Form.Item
            name="bio"
            label="个人简介"
          >
            <Input.TextArea
              placeholder="请输入个人简介"
              rows={4}
              maxLength={200}
              showCount
            />
          </Form.Item>

          <Form.Item
            name="avatar_url"
            label="头像URL"
          >
            <Input placeholder="请输入头像图片URL" />
          </Form.Item>

          <Form.Item>
            <Button
              type="primary"
              htmlType="submit"
              loading={loading}
            >
              保存修改
            </Button>
          </Form.Item>
        </Form>
      </Card>
    </div>
  )
}

export default Profile
