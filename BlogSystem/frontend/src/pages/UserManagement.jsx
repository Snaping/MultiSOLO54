import React, { useState } from 'react'
import { Table, Card, Tag, Space, Button, Input, Select, Avatar, Typography, message, Popconfirm } from 'antd'
import { SearchOutlined, EditOutlined, DeleteOutlined, UserOutlined } from '@ant-design/icons'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { usersApi } from '../api'
import { useAuthStore } from '../store/authStore'

const { Title } = Typography

const UserManagement = () => {
  const queryClient = useQueryClient()
  const { user: currentUser } = useAuthStore()
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [role, setRole] = useState('')

  const { data, isLoading } = useQuery({
    queryKey: ['admin-users', page, search, role],
    queryFn: () => usersApi.getList({ page, per_page: 10, search, role })
  })

  const updateMutation = useMutation({
    mutationFn: ({ id, ...data }) => usersApi.update(id, data),
    onSuccess: () => {
      message.success('用户更新成功')
      queryClient.invalidateQueries(['admin-users'])
    }
  })

  const deleteMutation = useMutation({
    mutationFn: (id) => usersApi.delete(id),
    onSuccess: () => {
      message.success('用户已停用')
      queryClient.invalidateQueries(['admin-users'])
    }
  })

  const columns = [
    {
      title: '用户',
      key: 'user',
      render: (_, record) => (
        <Space>
          <Avatar src={record.avatar_url} icon={<UserOutlined />} />
          <div>
            <div>{record.display_name || record.username}</div>
            <div style={{ fontSize: 12, color: '#999' }}>@{record.username}</div>
          </div>
        </Space>
      )
    },
    {
      title: '邮箱',
      dataIndex: 'email',
      key: 'email'
    },
    {
      title: '角色',
      dataIndex: 'role',
      key: 'role',
      render: (role) => (
        <Tag color={role === 'admin' ? 'red' : 'blue'}>
          {role === 'admin' ? '管理员' : '作者'}
        </Tag>
      )
    },
    {
      title: '状态',
      dataIndex: 'is_active',
      key: 'is_active',
      render: (isActive) => (
        <Tag color={isActive ? 'green' : 'red'}>
          {isActive ? '活跃' : '已停用'}
        </Tag>
      )
    },
    {
      title: '注册时间',
      dataIndex: 'created_at',
      key: 'created_at',
      render: (date) => new Date(date).toLocaleDateString()
    },
    {
      title: '操作',
      key: 'action',
      render: (_, record) => (
        <Space>
          <Popconfirm
            title="确定要修改用户角色？"
            onConfirm={() => updateMutation.mutate({
              id: record.id,
              role: record.role === 'admin' ? 'author' : 'admin'
            })}
            okText="确定"
            cancelText="取消"
          >
            <Button
              type="text"
              icon={<EditOutlined />}
              disabled={record.id === currentUser?.id}
            >
              {record.role === 'admin' ? '降为作者' : '升为管理员'}
            </Button>
          </Popconfirm>
          <Popconfirm
            title="确定要停用该用户？"
            onConfirm={() => deleteMutation.mutate(record.id)}
            okText="确定"
            cancelText="取消"
          >
            <Button
              type="text"
              danger
              icon={<DeleteOutlined />}
              disabled={record.id === currentUser?.id}
            >
              停用
            </Button>
          </Popconfirm>
        </Space>
      )
    }
  ]

  return (
    <div>
      <Card title="用户管理">
        <Space style={{ marginBottom: 16 }} wrap>
          <Input
            placeholder="搜索用户..."
            prefix={<SearchOutlined />}
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1) }}
            style={{ width: 200 }}
            allowClear
          />
          <Select
            placeholder="选择角色"
            value={role || undefined}
            onChange={(val) => { setRole(val || ''); setPage(1) }}
            style={{ width: 120 }}
            allowClear
          >
            <Select.Option value="admin">管理员</Select.Option>
            <Select.Option value="author">作者</Select.Option>
          </Select>
        </Space>

        <Table
          columns={columns}
          dataSource={data?.users || []}
          rowKey="id"
          loading={isLoading}
          pagination={{
            current: page,
            pageSize: 10,
            total: data?.total,
            onChange: setPage
          }}
        />
      </Card>
    </div>
  )
}

export default UserManagement
