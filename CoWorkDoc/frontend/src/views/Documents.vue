<template>
  <div class="documents-page">
    <div class="header">
      <h1>我的文档</h1>
      <button @click="showCreateModal = true" class="btn-primary">新建文档</button>
    </div>

    <div class="search-bar">
      <input
        v-model="searchQuery"
        type="text"
        placeholder="搜索文档..."
        @input="handleSearch"
      />
    </div>

    <div v-if="loading" class="loading">加载中...</div>
    <div v-else-if="documents.length === 0" class="empty">
      <p>还没有文档，创建一个开始吧！</p>
    </div>
    <div v-else class="documents-grid">
      <div
        v-for="doc in documents"
        :key="doc.id"
        class="document-card"
        @click="openDocument(doc.id)"
      >
        <h3>{{ doc.title }}</h3>
        <p class="date">更新于: {{ formatDate(doc.updated_at) }}</p>
        <div class="actions">
          <button @click.stop="deleteDocument(doc.id)" class="btn-delete">删除</button>
        </div>
      </div>
    </div>

    <div v-if="showCreateModal" class="modal">
      <div class="modal-content">
        <h2>新建文档</h2>
        <div class="form-group">
          <label>文档标题</label>
          <input v-model="newDocTitle" type="text" placeholder="输入文档标题" />
        </div>
        <div class="modal-actions">
          <button @click="showCreateModal = false" class="btn-secondary">取消</button>
          <button @click="createDocument" :disabled="!newDocTitle" class="btn-primary">创建</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { documentAPI } from '../services/api'

const router = useRouter()

const documents = ref([])
const loading = ref(false)
const searchQuery = ref('')
const showCreateModal = ref(false)
const newDocTitle = ref('')

const loadDocuments = async () => {
  loading.value = true
  try {
    const response = await documentAPI.list(1, 100, searchQuery.value)
    documents.value = response.data.documents
  } catch (error) {
    console.error('Failed to load documents:', error)
  } finally {
    loading.value = false
  }
}

const handleSearch = () => {
  loadDocuments()
}

const createDocument = async () => {
  if (!newDocTitle.value.trim()) return
  try {
    const response = await documentAPI.create({ title: newDocTitle.value, content: '' })
    showCreateModal.value = false
    newDocTitle.value = ''
    router.push(`/documents/${response.data.id}`)
  } catch (error) {
    console.error('Failed to create document:', error)
  }
}

const openDocument = (id) => {
  router.push(`/documents/${id}`)
}

const deleteDocument = async (id) => {
  if (!confirm('确定要删除这个文档吗？')) return
  try {
    await documentAPI.delete(id)
    loadDocuments()
  } catch (error) {
    console.error('Failed to delete document:', error)
  }
}

const formatDate = (dateString) => {
  const date = new Date(dateString)
  return date.toLocaleDateString('zh-CN')
}

onMounted(() => {
  loadDocuments()
})
</script>

<style scoped>
.documents-page {
  max-width: 1200px;
  margin: 0 auto;
}

.header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 2rem;
}

.header h1 {
  color: #2c3e50;
}

.btn-primary {
  background: #667eea;
  color: white;
  border: none;
  padding: 0.75rem 1.5rem;
  border-radius: 4px;
  cursor: pointer;
  font-size: 1rem;
}

.btn-primary:hover:not(:disabled) {
  background: #5568d3;
}

.btn-primary:disabled {
  opacity: 0.7;
  cursor: not-allowed;
}

.search-bar {
  margin-bottom: 1.5rem;
}

.search-bar input {
  width: 100%;
  max-width: 400px;
  padding: 0.75rem;
  border: 1px solid #ddd;
  border-radius: 4px;
  font-size: 1rem;
}

.loading, .empty {
  text-align: center;
  padding: 3rem;
  color: #666;
}

.documents-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 1.5rem;
}

.document-card {
  background: white;
  padding: 1.5rem;
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  cursor: pointer;
  transition: transform 0.2s, box-shadow 0.2s;
}

.document-card:hover {
  transform: translateY(-4px);
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.15);
}

.document-card h3 {
  margin-bottom: 0.5rem;
  color: #2c3e50;
}

.date {
  color: #999;
  font-size: 0.875rem;
}

.actions {
  margin-top: 1rem;
  display: flex;
  gap: 0.5rem;
}

.btn-delete {
  background: #e74c3c;
  color: white;
  border: none;
  padding: 0.5rem 1rem;
  border-radius: 4px;
  cursor: pointer;
}

.btn-delete:hover {
  background: #c0392b;
}

.modal {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 1000;
}

.modal-content {
  background: white;
  padding: 2rem;
  border-radius: 8px;
  width: 100%;
  max-width: 400px;
}

.modal-content h2 {
  margin-bottom: 1.5rem;
  color: #2c3e50;
}

.form-group {
  margin-bottom: 1rem;
}

.form-group label {
  display: block;
  margin-bottom: 0.5rem;
  color: #555;
}

.form-group input {
  width: 100%;
  padding: 0.75rem;
  border: 1px solid #ddd;
  border-radius: 4px;
  font-size: 1rem;
}

.modal-actions {
  display: flex;
  justify-content: flex-end;
  gap: 1rem;
  margin-top: 1.5rem;
}

.btn-secondary {
  background: #95a5a6;
  color: white;
  border: none;
  padding: 0.75rem 1.5rem;
  border-radius: 4px;
  cursor: pointer;
}

.btn-secondary:hover {
  background: #7f8c8d;
}
</style>
