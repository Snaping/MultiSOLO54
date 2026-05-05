import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  Table, Card, Tag, Space, Button, Input, Select, DatePicker,
  Typography, Dropdown, Modal, message, Popconfirm
} from 'antd'
import {
  EditOutlined, DeleteOutlined, EyeOutlined, MoreOutlined,
  PlusOutlined, SearchOutlined
} from '@ant-design/icons'
import { articlesApi } from '../api'
import { useAuthStore } from '../store/authStore'
import dayjs from 'dayjs'

const { Title } = Typography

const ArticleList = () => {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { user } = useAuthStore()
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('')

  const { data, isLoading } = useQuery({
    queryKey: ['my-articles', page, search, status],
    queryFn: () => articlesApi.getList({
      page,
      per_page: 10,
      author_id: user?.id,
      search,
      status
    })
  })

  const deleteMutation = useMutation({
    mutationFn: (id) => articlesApi.delete(id),
    onSuccess: () => {
      message.success('文章已删除')
      queryClient.invalidateQueries(['my-articles'])
    }
  })

  const columns = [
    {
      title: '标题',
      dataIndex: 'title',
      key: 'title',
      render: (text, record) => (
        <a onClick={() => navigate(`/article/${record.slug}`)}>{text}</a>
      )
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      render: (status) => (
        <Tag color={status === 'published' ? 'green' : 'orange'}>
          {status === 'published' ? '已发布' : '草稿'}
        </Tag>
      )
    },
    {
      title: '分类',
      dataIndex: 'category',
      key: 'category',
      render: (category) => category?.name || '-'
    },
    {
      title: '浏览',
      dataIndex: 'view_count',
      key: 'view_count'
    },
    {
      title: '点赞',
      dataIndex: 'like_count',
      key: 'like_count'
    },
    {
      title: '评论',
      dataIndex: 'comment_count',
      key: 'comment_count'
    },
    {
      title: '发布时间',
      dataIndex: 'published_at',
      key: 'published_at',
      render: (date) => date ? dayjs(date).format('YYYY-MM-DD') : '-'
    },
    {
      title: '操作',
      key: 'action',
      render: (_, record) => (
        <Space>
          <Button
            type="text"
            icon={<EyeOutlined />}
            onClick={() => navigate(`/article/${record.slug}`)}
          />
          <Button
            type="text"
            icon={<EditOutlined />}
            onClick={() => navigate(`/editor/${record.id}`)}
          />
          <Popconfirm
            title="确定删除这篇文章？"
            onConfirm={() => deleteMutation.mutate(record.id)}
            okText="确定"
            cancelText="取消"
          >
            <Button type="text" danger icon={<DeleteOutlined />} />
          </Popconfirm>
        </Space>
      )
    }
  ]

  return (
    <div>
      <Card
        title="我的文章"
        extra={
          <Button
            type="primary"
            icon={<PlusOutlined />}
            onClick={() => navigate('/editor')}
          >
            写文章
          </Button>
        }
      >
        <Space style={{ marginBottom: 16 }} wrap>
          <Input
            placeholder="搜索文章..."
            prefix={<SearchOutlined />}
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1) }}
            style={{ width: 200 }}
            allowClear
          />
          <Select
            placeholder="选择状态"
            value={status || undefined}
            onChange={(val) => { setStatus(val || ''); setPage(1) }}
            style={{ width: 120 }}
            allowClear
          >
            <Select.Option value="published">已发布</Select.Option>
            <Select.Option value="draft">草稿</Select.Option>
          </Select>
        </Space>

        <Table
          columns={columns}
          dataSource={data?.articles || []}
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

export default ArticleList
