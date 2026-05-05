import React, { useState, useEffect, useRef } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useQuery, useMutation } from '@tanstack/react-query'
import {
  Card, Form, Input, Select, Switch, Button, Space, Typography,
  message, Upload, Spin, Tag, AutoComplete
} from 'antd'
import { SaveOutlined, EyeOutlined, UploadOutlined } from '@ant-design/icons'
import { articlesApi, categoriesApi, tagsApi } from '../api'
import { useAuthStore } from '../store/authStore'
import Editor from '../components/Editor'

const { Title } = Typography
const { TextArea } = Input

const ArticleEditor = () => {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user } = useAuthStore()
  const [form] = Form.useForm()
  const [content, setContent] = useState('')
  const [contentType, setContentType] = useState('markdown')
  const [selectedTags, setSelectedTags] = useState([])
  const [tagSearch, setTagSearch] = useState('')
  const [autoTags, setAutoTags] = useState([])

  const isEdit = !!id

  const { data: articleData, isLoading: isLoadingArticle } = useQuery({
    queryKey: ['article', id],
    queryFn: () => articlesApi.getById(id),
    enabled: isEdit
  })

  const { data: categoriesData } = useQuery({
    queryKey: ['categories'],
    queryFn: () => categoriesApi.getList({ include_children: 'false' })
  })

  const { data: tagsData } = useQuery({
    queryKey: ['tags', tagSearch],
    queryFn: () => tagsApi.getList({ search: tagSearch })
  })

  const createMutation = useMutation({
    mutationFn: (data) => articlesApi.create(data),
    onSuccess: () => {
      message.success('文章创建成功')
      navigate('/my-articles')
    },
    onError: (error) => {
      message.error(error.message || '创建失败')
    }
  })

  const updateMutation = useMutation({
    mutationFn: (data) => articlesApi.update(id, data),
    onSuccess: () => {
      message.success('文章更新成功')
      navigate(`/article/${articleData?.article?.slug}`)
    },
    onError: (error) => {
      message.error(error.message || '更新失败')
    }
  })

  useEffect(() => {
    if (articleData?.article) {
      form.setFieldsValue({
        title: articleData.article.title,
        excerpt: articleData.article.excerpt,
        category_id: articleData.article.category?.id,
        status: articleData.article.status === 'published',
        is_featured: articleData.article.is_featured,
        cover_image: articleData.article.cover_image
      })
      setContent(articleData.article.content)
      setContentType(articleData.article.content_type || 'markdown')
      setSelectedTags(articleData.article.tags?.map(t => t.id) || [])
    }
  }, [articleData, form])

  useEffect(() => {
    if (tagsData?.tags) {
      setAutoTags(tagsData.tags.map(t => ({ value: t.id, label: t.name })))
    }
  }, [tagsData])

  const handleContentChange = (value) => {
    setContent(value)
  }

  const handleSubmit = async (values) => {
    const data = {
      ...values,
      content,
      content_type: contentType,
      tags: selectedTags,
      status: values.status ? 'published' : 'draft',
      is_featured: values.is_featured || false
    }
    delete data.status

    if (isEdit) {
      updateMutation.mutate(data)
    } else {
      createMutation.mutate(data)
    }
  }

  const handleTagSelect = (value) => {
    if (value && !selectedTags.includes(value)) {
      setSelectedTags([...selectedTags, value])
    }
    setTagSearch('')
  }

  const handleTagClose = (tagId) => {
    setSelectedTags(selectedTags.filter(id => id !== tagId))
  }

  if (isEdit && isLoadingArticle) {
    return (
      <div style={{ textAlign: 'center', padding: 48 }}>
        <Spin size="large" />
      </div>
    )
  }

  return (
    <Card>
      <Title level={4}>{isEdit ? '编辑文章' : '写文章'}</Title>

      <Form
        form={form}
        layout="vertical"
        onFinish={handleSubmit}
        initialValues={{
          status: false,
          is_featured: false
        }}
      >
        <Form.Item
          name="title"
          label="标题"
          rules={[{ required: true, message: '请输入文章标题' }]}
        >
          <Input placeholder="请输入文章标题" size="large" />
        </Form.Item>

        <Form.Item
          name="content"
          label="内容"
          rules={[{ required: true, message: '请输入文章内容' }]}
        >
          <div>
            <Space style={{ marginBottom: 8 }}>
              <Button
                type={contentType === 'markdown' ? 'primary' : 'default'}
                onClick={() => setContentType('markdown')}
              >
                Markdown
              </Button>
              <Button
                type={contentType === 'html' ? 'primary' : 'default'}
                onClick={() => setContentType('html')}
              >
                富文本
              </Button>
            </Space>
            <Editor
              value={content}
              onChange={handleContentChange}
              type={contentType}
            />
          </div>
        </Form.Item>

        <Form.Item name="excerpt" label="摘要">
          <TextArea
            placeholder="请输入文章摘要（可选）"
            rows={3}
            showCount
            maxLength={300}
          />
        </Form.Item>

        <Space wrap>
          <Form.Item name="category_id" label="分类" style={{ marginBottom: 0 }}>
            <Select
              placeholder="选择分类"
              style={{ width: 200 }}
              allowClear
            >
              {categoriesData?.categories?.map(cat => (
                <Select.Option key={cat.id} value={cat.id}>{cat.name}</Select.Option>
              ))}
            </Select>
          </Form.Item>

          <Form.Item label="标签" style={{ marginBottom: 0 }}>
            <Space wrap>
              {selectedTags.map(tagId => {
                const tag = autoTags.find(t => t.value === tagId)
                return (
                  <Tag
                    key={tagId}
                    closable
                    onClose={() => handleTagClose(tagId)}
                  >
                    {tag?.label || tagId}
                  </Tag>
                )
              })}
              <AutoComplete
                value={tagSearch}
                onChange={setTagSearch}
                onSelect={handleTagSelect}
                options={autoTags.filter(t => !selectedTags.includes(t.value))}
                placeholder="添加标签"
                style={{ width: 150 }}
              />
            </Space>
          </Form.Item>
        </Space>

        <Form.Item name="cover_image" label="封面图片URL">
          <Input placeholder="请输入封面图片URL" />
        </Form.Item>

        <Form.Item name="is_featured" label="设为精选" valuePropName="checked">
          <Switch />
        </Form.Item>

        <Form.Item name="status" label="立即发布" valuePropName="checked">
          <Switch />
        </Form.Item>

        <Form.Item>
          <Space>
            <Button
              type="primary"
              htmlType="submit"
              icon={<SaveOutlined />}
              loading={createMutation.isPending || updateMutation.isPending}
            >
              {form.getFieldValue('status') ? '发布' : '保存草稿'}
            </Button>
            <Button onClick={() => navigate(-1)}>
              取消
            </Button>
          </Space>
        </Form.Item>
      </Form>
    </Card>
  )
}

export default ArticleEditor
