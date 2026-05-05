import React, { useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Card, Typography, Space, Avatar, Tag, Button, Divider, Spin, message } from 'antd'
import {
  EyeOutlined,
  LikeOutlined,
  EditOutlined,
  DeleteOutlined,
  UserOutlined,
  CalendarOutlined
} from '@ant-design/icons'
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter'
import { tomorrow } from 'react-syntax-highlighter/dist/esm/styles/prism'
import Markdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { articlesApi } from '../api'
import { useAuthStore } from '../store/authStore'
import CommentSection from '../components/CommentSection'
import dayjs from 'dayjs'

const { Title, Text, Paragraph } = Typography

const ArticleDetail = () => {
  const { slug } = useParams()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { user, isAuthenticated } = useAuthStore()
  const [liked, setLiked] = useState(false)

  const { data, isLoading, error } = useQuery({
    queryKey: ['article', slug],
    queryFn: () => articlesApi.getBySlug(slug)
  })

  const likeMutation = useMutation({
    mutationFn: () => articlesApi.like(data.article.id),
    onSuccess: () => {
      setLiked(true)
      message.success('点赞成功')
      queryClient.invalidateQueries(['article', slug])
    }
  })

  const deleteMutation = useMutation({
    mutationFn: () => articlesApi.delete(data.article.id),
    onSuccess: () => {
      message.success('文章已删除')
      navigate('/')
    }
  })

  if (isLoading) {
    return (
      <div style={{ textAlign: 'center', padding: 48 }}>
        <Spin size="large" />
      </div>
    )
  }

  if (error || !data?.article) {
    return (
      <Card>
        <Title level={4}>文章不存在或已被删除</Title>
        <Button onClick={() => navigate('/')}>返回首页</Button>
      </Card>
    )
  }

  const article = data.article
  const canEdit = isAuthenticated && (user?.id === article.author?.id || user?.role === 'admin')

  return (
    <div>
      <Card
        style={{ marginBottom: 24 }}
        cover={article.cover_image && (
          <img
            alt={article.title}
            src={article.cover_image}
            style={{ maxHeight: 400, objectFit: 'cover', width: '100%' }}
          />
        )}
      >
        <Space direction="vertical" size="large" style={{ width: '100%' }}>
          <div>
            <Space wrap>
              {article.is_featured && <Tag color="gold">精选</Tag>}
              {article.tags?.map(tag => (
                <Tag key={tag.id} color="blue">{tag.name}</Tag>
              ))}
            </Space>
          </div>

          <Title level={2} style={{ marginBottom: 8 }}>{article.title}</Title>

          <div style={{ display: 'flex', alignItems: 'center', gap: 16, color: '#666' }}>
            <Space>
              <Avatar src={article.author?.avatar_url} icon={<UserOutlined />} />
              <Text strong>{article.author?.display_name}</Text>
            </Space>
            <Text type="secondary">
              <CalendarOutlined /> {dayjs(article.published_at || article.created_at).format('YYYY-MM-DD HH:mm')}
            </Text>
            <Text type="secondary">
              <EyeOutlined /> {article.view_count} 阅读
            </Text>
            <Text type="secondary">
              <LikeOutlined /> {article.like_count} 点赞
            </Text>
          </div>

          {canEdit && (
            <Space>
              <Button
                type="primary"
                icon={<EditOutlined />}
                onClick={() => navigate(`/editor/${article.id}`)}
              >
                编辑
              </Button>
              <Button
                danger
                icon={<DeleteOutlined />}
                onClick={() => {
                  if (window.confirm('确定要删除这篇文章吗？')) {
                    deleteMutation.mutate()
                  }
                }}
              >
                删除
              </Button>
            </Space>
          )}

          <Divider />

          <div className="markdown-content">
            {article.content_type === 'markdown' ? (
              <Markdown
                remarkPlugins={[remarkGfm]}
                components={{
                  code({ node, inline, className, children, ...props }) {
                    const match = /language-(\w+)/.exec(className || '')
                    return !inline && match ? (
                      <SyntaxHighlighter
                        style={tomorrow}
                        language={match[1]}
                        PreTag="div"
                        {...props}
                      >
                        {String(children).replace(/\n$/, '')}
                      </SyntaxHighlighter>
                    ) : (
                      <code className={className} {...props}>
                        {children}
                      </code>
                    )
                  }
                }}
              >
                {article.content}
              </Markdown>
            ) : (
              <div dangerouslySetInnerHTML={{ __html: article.content_html }} />
            )}
          </div>

          <Divider />

          <Space>
            <Button
              icon={<LikeOutlined />}
              onClick={() => likeMutation.mutate()}
              disabled={liked}
              type={liked ? 'primary' : 'default'}
            >
              {liked ? '已点赞' : '点赞'}
            </Button>
            <Text type="secondary">喜欢这篇文章吗？给作者一个鼓励吧！</Text>
          </Space>
        </Space>
      </Card>

      <Card title="评论">
        <CommentSection articleId={article.id} />
      </Card>
    </div>
  )
}

export default ArticleDetail
