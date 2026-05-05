import React, { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { List, Avatar, Button, Input, Space, Typography, Spin, message, Popconfirm, Divider } from 'antd'
import { UserOutlined, LikeOutlined, DeleteOutlined, MessageOutlined } from '@ant-design/icons'
import { commentsApi } from '../api'
import { useAuthStore } from '../store/authStore'
import dayjs from 'dayjs'
import relativeTime from 'dayjs/plugin/relativeTime'

dayjs.extend(relativeTime)

const { Text, Paragraph } = Typography
const { TextArea } = Input

const CommentItem = ({ comment, articleId, onReply }) => {
  const queryClient = useQueryClient()
  const { user, isAuthenticated } = useAuthStore()
  const [showReplyInput, setShowReplyInput] = useState(false)
  const [replyContent, setReplyContent] = useState('')

  const deleteMutation = useMutation({
    mutationFn: () => commentsApi.delete(comment.id),
    onSuccess: () => {
      message.success('评论已删除')
      queryClient.invalidateQueries(['comments', articleId])
    }
  })

  const likeMutation = useMutation({
    mutationFn: () => commentsApi.like(comment.id),
    onSuccess: () => {
      message.success('点赞成功')
      queryClient.invalidateQueries(['comments', articleId])
    }
  })

  const replyMutation = useMutation({
    mutationFn: (data) => commentsApi.create({ ...data, article_id: articleId, parent_id: comment.id }),
    onSuccess: () => {
      message.success('回复成功')
      setReplyContent('')
      setShowReplyInput(false)
      queryClient.invalidateQueries(['comments', articleId])
    }
  })

  const canDelete = isAuthenticated && (user?.id === comment.author?.id || user?.role === 'admin')
  const canLike = isAuthenticated && user?.id !== comment.author?.id

  const handleSubmitReply = () => {
    if (!replyContent.trim()) {
      message.warning('请输入回复内容')
      return
    }
    replyMutation.mutate({ content: replyContent })
  }

  return (
    <div style={{ marginBottom: 16 }}>
      <div style={{ display: 'flex', gap: 12 }}>
        <Avatar src={comment.author?.avatar_url} icon={<UserOutlined />} />
        <div style={{ flex: 1 }}>
          <Space>
            <Text strong>{comment.author?.display_name}</Text>
            <Text type="secondary" style={{ fontSize: 12 }}>
              {dayjs(comment.created_at).fromNow()}
            </Text>
          </Space>

          <div
            className="markdown-content"
            style={{ marginTop: 4, marginBottom: 8 }}
            dangerouslySetInnerHTML={{ __html: comment.content_html || comment.content }}
          />

          <Space size="small">
            {canLike && (
              <Button
                type="text"
                size="small"
                icon={<LikeOutlined />}
                onClick={() => likeMutation.mutate()}
              >
                {comment.like_count > 0 && comment.like_count}
              </Button>
            )}
            {!canLike && comment.like_count > 0 && (
              <Text type="secondary" style={{ fontSize: 12 }}>
                {comment.like_count} 点赞
              </Text>
            )}

            {isAuthenticated && !comment.parent_id && (
              <Button
                type="text"
                size="small"
                icon={<MessageOutlined />}
                onClick={() => setShowReplyInput(!showReplyInput)}
              >
                回复
              </Button>
            )}

            {canDelete && (
              <Popconfirm
                title="确定删除这条评论？"
                onConfirm={() => deleteMutation.mutate()}
                okText="确定"
                cancelText="取消"
              >
                <Button type="text" size="small" danger icon={<DeleteOutlined />}>
                  删除
                </Button>
              </Popconfirm>
            )}
          </Space>

          {showReplyInput && (
            <div style={{ marginTop: 12 }}>
              <TextArea
                value={replyContent}
                onChange={e => setReplyContent(e.target.value)}
                placeholder={`回复 @${comment.author?.username}...`}
                rows={2}
                style={{ marginBottom: 8 }}
              />
              <Space>
                <Button
                  type="primary"
                  size="small"
                  onClick={handleSubmitReply}
                  loading={replyMutation.isPending}
                >
                  提交回复
                </Button>
                <Button size="small" onClick={() => setShowReplyInput(false)}>
                  取消
                </Button>
              </Space>
            </div>
          )}

          {comment.replies?.length > 0 && (
            <div style={{ marginTop: 12, marginLeft: 12, paddingLeft: 12, borderLeft: '2px solid #e8e8e8' }}>
              {comment.replies.map(reply => (
                <CommentItem key={reply.id} comment={reply} articleId={articleId} onReply={onReply} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

const CommentSection = ({ articleId }) => {
  const { user, isAuthenticated } = useAuthStore()
  const queryClient = useQueryClient()
  const [newComment, setNewComment] = useState('')
  const [page, setPage] = useState(1)

  const { data, isLoading } = useQuery({
    queryKey: ['comments', articleId, page],
    queryFn: () => commentsApi.getList({ article_id: articleId, page, per_page: 20 })
  })

  const createMutation = useMutation({
    mutationFn: (content) => commentsApi.create({ content, article_id: articleId }),
    onSuccess: () => {
      message.success('评论成功')
      setNewComment('')
      queryClient.invalidateQueries(['comments', articleId])
    }
  })

  const handleSubmit = () => {
    if (!newComment.trim()) {
      message.warning('请输入评论内容')
      return
    }
    createMutation.mutate(newComment)
  }

  if (!isAuthenticated) {
    return (
      <Text type="secondary">请登录后发表评论</Text>
    )
  }

  return (
    <div>
      <div style={{ marginBottom: 24 }}>
        <Paragraph type="secondary" style={{ marginBottom: 8 }}>
         发表评论（支持 @ 用户）
        </Paragraph>
        <TextArea
          value={newComment}
          onChange={e => setNewComment(e.target.value)}
          placeholder="写下你的评论... 使用 @用户名 来提及用户"
          rows={3}
          style={{ marginBottom: 8 }}
        />
        <Button
          type="primary"
          onClick={handleSubmit}
          loading={createMutation.isPending}
        >
          发表评论
        </Button>
      </div>

      <Divider />

      {isLoading ? (
        <div style={{ textAlign: 'center', padding: 24 }}>
          <Spin />
        </div>
      ) : (
        <>
          <Text type="secondary" style={{ marginBottom: 16, display: 'block' }}>
            共 {data?.total || 0} 条评论
          </Text>
          <List
            dataSource={data?.comments || []}
            renderItem={comment => (
              <List.Item>
                <CommentItem comment={comment} articleId={articleId} />
              </List.Item>
            )}
          />
          {data?.pages > 1 && (
            <div style={{ textAlign: 'center', marginTop: 16 }}>
              <Button onClick={() => setPage(p => p - 1)} disabled={page <= 1}>
                上一页
              </Button>
              <Text style={{ margin: '0 16px' }}>
                第 {page} / {data?.pages} 页
              </Text>
              <Button onClick={() => setPage(p => p + 1)} disabled={page >= data?.pages}>
                下一页
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  )
}

export default CommentSection
