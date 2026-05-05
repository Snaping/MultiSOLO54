import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { List, Card, Tag, Avatar, Space, Typography, Input, Select, Spin } from 'antd'
import { SearchOutlined, EyeOutlined, LikeOutlined, CommentOutlined, UserOutlined } from '@ant-design/icons'
import { useQuery } from '@tanstack/react-query'
import { articlesApi, categoriesApi } from '../api'
import dayjs from 'dayjs'

const { Meta } = Card
const { Title } = Typography

const Home = () => {
  const navigate = useNavigate()
  const [search, setSearch] = useState('')
  const [categoryId, setCategoryId] = useState('')
  const [page, setPage] = useState(1)

  const { data: articlesData, isLoading } = useQuery({
    queryKey: ['articles', { page, search, category_id: categoryId }],
    queryFn: () => articlesApi.getList({ page, per_page: 10, search, category_id: categoryId })
  })

  const { data: categoriesData } = useQuery({
    queryKey: ['categories'],
    queryFn: () => categoriesApi.getList({ include_children: 'false' })
  })

  return (
    <div>
      <div style={{ marginBottom: 24, display: 'flex', gap: 16, flexWrap: 'wrap' }}>
        <Input
          placeholder="搜索文章..."
          prefix={<SearchOutlined />}
          value={search}
          onChange={e => { setSearch(e.target.value); setPage(1) }}
          style={{ width: 300 }}
          allowClear
        />
        <Select
          placeholder="选择分类"
          value={categoryId || undefined}
          onChange={val => { setCategoryId(val || ''); setPage(1) }}
          style={{ width: 200 }}
          allowClear
        >
          {categoriesData?.categories?.map(cat => (
            <Select.Option key={cat.id} value={cat.id}>{cat.name}</Select.Option>
          ))}
        </Select>
      </div>

      {isLoading ? (
        <div style={{ textAlign: 'center', padding: 48 }}>
          <Spin size="large" />
        </div>
      ) : (
        <>
          <List
            grid={{ gutter: 16, xs: 1, sm: 1, md: 2, lg: 2, xl: 3 }}
            dataSource={articlesData?.articles || []}
            pagination={{
              current: page,
              pageSize: 10,
              total: articlesData?.total,
              onChange: setPage,
              showSizeChanger: false
            }}
            renderItem={article => (
              <List.Item>
                <Card
                  hoverable
                  cover={article.cover_image && (
                    <img
                      alt={article.title}
                      src={article.cover_image}
                      style={{ height: 200, objectFit: 'cover' }}
                    />
                  )}
                  onClick={() => navigate(`/article/${article.slug}`)}
                >
                  <Meta
                    title={
                      <Space>
                        {article.title}
                        {article.is_featured && <Tag color="gold">精选</Tag>}
                      </Space>
                    }
                    description={
                      <div>
                        {article.excerpt && (
                          <p style={{ color: '#666', marginBottom: 8 }}>
                            {article.excerpt.length > 80
                              ? article.excerpt.slice(0, 80) + '...'
                              : article.excerpt}
                          </p>
                        )}
                        <Space style={{ color: '#999', fontSize: 12 }}>
                          <Avatar src={article.author?.avatar_url} size="small" icon={<UserOutlined />} />
                          <span>{article.author?.display_name}</span>
                          <span>·</span>
                          <span>{dayjs(article.published_at || article.created_at).format('YYYY-MM-DD')}</span>
                        </Space>
                        <div style={{ marginTop: 8, display: 'flex', gap: 16, color: '#999' }}>
                          <span><EyeOutlined /> {article.view_count}</span>
                          <span><LikeOutlined /> {article.like_count}</span>
                          <span><CommentOutlined /> {article.comment_count}</span>
                        </div>
                        {article.tags?.length > 0 && (
                          <div style={{ marginTop: 8 }}>
                            {article.tags.slice(0, 3).map(tag => (
                              <Tag key={tag.id} color="blue">{tag.name}</Tag>
                            ))}
                          </div>
                        )}
                      </div>
                    }
                  />
                </Card>
              </List.Item>
            )}
          />
          {(!articlesData?.articles || articlesData.articles.length === 0) && (
            <div style={{ textAlign: 'center', padding: 48, color: '#999' }}>
              暂无文章
            </div>
          )}
        </>
      )}
    </div>
  )
}

export default Home
