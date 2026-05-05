<template>
  <div class="editor-page">
    <div class="editor-header">
      <input
        v-model="documentTitle"
        @blur="saveTitle"
        class="title-input"
        placeholder="文档标题"
      />
      <div class="header-actions">
        <div class="users-list" v-if="activeUsers.length > 0">
          <span v-for="user in activeUsers" :key="user.user_id" class="user-badge">
            {{ user.username }}
          </span>
        </div>
        <button @click="showVersionPanel = !showVersionPanel" class="btn-secondary">
          版本历史
        </button>
        <button @click="showShareModal = true" class="btn-secondary">分享</button>
        <button @click="saveVersion" class="btn-primary">保存版本</button>
      </div>
    </div>

    <div class="editor-container">
      <div class="editor-wrapper">
        <div ref="quillEditor" class="quill-editor"></div>
      </div>

      <div v-if="showVersionPanel" class="version-panel">
        <h3>版本历史</h3>
        <div v-if="versions.length === 0" class="empty-versions">
          暂无版本记录
        </div>
        <div v-else class="versions-list">
          <div
            v-for="version in versions"
            :key="version.id"
            class="version-item"
          >
            <div class="version-info">
              <span class="version-number">v{{ version.version_number }}</span>
              <span class="version-date">{{ formatDate(version.created_at) }}</span>
            </div>
            <button @click="rollbackToVersion(version.id)" class="btn-rollback">
              恢复此版本
            </button>
          </div>
        </div>
      </div>
    </div>

    <div v-if="showShareModal" class="modal">
      <div class="modal-content">
        <h2>分享文档</h2>
        <div class="form-group">
          <label>选择权限</label>
          <select v-model="sharePermission">
            <option value="view">查看</option>
            <option value="edit">编辑</option>
          </select>
        </div>
        <div class="form-group">
          <label>链接有效期（小时）</label>
          <input v-model="shareExpires" type="number" placeholder="不限制" />
        </div>
        <div v-if="shareLink" class="share-link-box">
          <p>分享链接：</p>
          <input :value="shareLink" readonly @click="copyLink" />
          <button @click="copyLink" class="btn-copy">复制</button>
        </div>
        <div class="modal-actions">
          <button @click="generateShareLink" class="btn-primary">生成分享链接</button>
          <button @click="showShareModal = false" class="btn-secondary">关闭</button>
        </div>
      </div>
    </div>

    <div v-if="connecting" class="connection-status">
      正在连接协作服务器...
    </div>
    <div v-if="connectionError" class="connection-error">
      {{ connectionError }}
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import Quill from 'quill'
import 'quill/dist/quill.snow.css'
import { documentAPI, versionAPI, permissionAPI } from '../services/api'
import { useAuthStore } from '../stores/auth'

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()

const quillEditor = ref(null)
let quill = null

const documentTitle = ref('')
const documentId = ref(route.params.id)
const content = ref('')
const versions = ref([])
const activeUsers = ref([])

const showVersionPanel = ref(false)
const showShareModal = ref(false)
const sharePermission = ref('view')
const shareExpires = ref(null)
const shareLink = ref('')

const connecting = ref(false)
const connectionError = ref(null)

let ws = null
let reconnectTimer = null
let saveTimer = null

const connectWebSocket = () => {
  const token = localStorage.getItem('token')
  if (!token) return

  connecting.value = true
  connectionError.value = null

  const wsProtocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
  const wsUrl = `${wsProtocol}//${window.location.host}/ws/${documentId.value}?token=${token}`

  ws = new WebSocket(wsUrl)

  ws.onopen = () => {
    connecting.value = false
    console.log('WebSocket connected')
  }

  ws.onmessage = (event) => {
    const data = JSON.parse(event.data)
    handleWebSocketMessage(data)
  }

  ws.onerror = (error) => {
    console.error('WebSocket error:', error)
    connectionError.value = '连接失败，请刷新页面'
    connecting.value = false
  }

  ws.onclose = () => {
    connecting.value = false
    reconnectTimer = setTimeout(connectWebSocket, 3000)
  }
}

const handleWebSocketMessage = (data) => {
  switch (data.type) {
    case 'init':
      if (quill && data.content !== undefined) {
        const currentContent = quill.getText()
        if (currentContent.trim() === '' && data.content) {
          quill.setText(data.content)
        }
      }
      activeUsers.value = data.users || []
      break

    case 'join':
    case 'leave':
    case 'users':
      activeUsers.value = data.users || []
      break

    case 'operation':
      if (quill && data.user_id !== authStore.user?.id) {
        applyOperation(data.operation)
      }
      break

    case 'cursor':
      break

    case 'sync':
      if (quill && data.content) {
        quill.setText(data.content)
      }
      break
  }
}

const applyOperation = (operation) => {
  if (!operation || !quill) return

  const { type, position, length, text, source } = operation

  if (type === 'insert') {
    quill.insertText(position, text || '', 'user')
  } else if (type === 'delete') {
    quill.deleteText(position, length || 0, 'user')
  } else if (type === 'retain') {
  }
}

const sendOperation = (type, position, length = 0, text = '') => {
  if (ws && ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify({
      type: 'operation',
      operation: { type, position, length, text }
    }))
  }
}

const sendCursorPosition = () => {
  if (ws && ws.readyState === WebSocket.OPEN && quill) {
    const selection = quill.getSelection()
    if (selection) {
      ws.send(JSON.stringify({
        type: 'cursor',
        position: selection.index
      }))
    }
  }
}

const saveContent = () => {
  if (!quill) return
  const html = quill.root.innerHTML
  const text = quill.getText()

  if (text.trim() === '') return

  documentAPI.update(documentId.value, {
    title: documentTitle.value,
    content: text
  }).catch(err => console.error('Failed to save:', err))
}

watch(content, () => {
  if (saveTimer) clearTimeout(saveTimer)
  saveTimer = setTimeout(saveContent, 1000)
})

const saveTitle = () => {
  documentAPI.update(documentId.value, {
    title: documentTitle.value
  }).catch(err => console.error('Failed to save title:', err))
}

const loadDocument = async () => {
  try {
    const response = await documentAPI.get(documentId.value)
    documentTitle.value = response.data.title
    content.value = response.data.content || ''
  } catch (error) {
    console.error('Failed to load document:', error)
    router.push('/documents')
  }
}

const loadVersions = async () => {
  try {
    const response = await versionAPI.list(documentId.value)
    versions.value = response.data
  } catch (error) {
    console.error('Failed to load versions:', error)
  }
}

const saveVersion = async () => {
  if (!quill) return
  try {
    await versionAPI.create(documentId.value, {
      content: quill.getText()
    })
    loadVersions()
  } catch (error) {
    console.error('Failed to save version:', error)
  }
}

const rollbackToVersion = async (versionId) => {
  if (!confirm('确定要恢复到该版本吗？')) return
  try {
    await versionAPI.rollback(documentId.value, versionId)
    loadDocument()
    loadVersions()
  } catch (error) {
    console.error('Failed to rollback:', error)
  }
}

const generateShareLink = async () => {
  try {
    const response = await permissionAPI.createShare(documentId.value, {
      permission_level: sharePermission.value,
      expires_in_hours: shareExpires.value || null
    })
    shareLink.value = `${window.location.origin}${response.data.share_url}`
  } catch (error) {
    console.error('Failed to create share link:', error)
  }
}

const copyLink = () => {
  navigator.clipboard.writeText(shareLink.value)
  alert('链接已复制到剪贴板')
}

const formatDate = (dateString) => {
  const date = new Date(dateString)
  return date.toLocaleString('zh-CN')
}

onMounted(async () => {
  await loadDocument()
  await loadVersions()

  if (quillEditor.value) {
    quill = new Quill(quillEditor.value, {
      theme: 'snow',
      placeholder: '开始编辑文档...',
      modules: {
        toolbar: [
          [{ 'header': [1, 2, 3, false] }],
          ['bold', 'italic', 'underline'],
          [{ 'list': 'ordered'}, { 'list': 'bullet' }],
          ['clean']
        ]
      }
    })

    if (content.value) {
      quill.setText(content.value)
    }

    quill.on('text-change', (delta, oldDelta, source) => {
      if (source === 'user') {
        const ops = delta.ops
        if (ops.length === 1 && ops[0].insert !== undefined) {
          if (ops[0].insert === '\n') {
            sendOperation('insert', 0, 0, '\n')
          }
        } else if (ops.length === 2 && ops[0].retain !== undefined && ops[1].insert === '\n') {
          sendOperation('insert', ops[0].retain, 0, '\n')
        }
      }
    })

    quill.on('selection-change', (range) => {
      if (range) {
        sendCursorPosition()
      }
    })
  }

  connectWebSocket()
})

onUnmounted(() => {
  if (reconnectTimer) clearTimeout(reconnectTimer)
  if (saveTimer) clearTimeout(saveTimer)
  if (ws) ws.close()
})
</script>

<style scoped>
.editor-page {
  height: calc(100vh - 80px);
  display: flex;
  flex-direction: column;
}

.editor-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 1rem;
  background: white;
  border-bottom: 1px solid #e0e0e0;
}

.title-input {
  font-size: 1.5rem;
  font-weight: bold;
  border: none;
  outline: none;
  width: 300px;
  color: #2c3e50;
}

.title-input:focus {
  border-bottom: 2px solid #667eea;
}

.header-actions {
  display: flex;
  align-items: center;
  gap: 1rem;
}

.users-list {
  display: flex;
  gap: 0.5rem;
}

.user-badge {
  background: #667eea;
  color: white;
  padding: 0.25rem 0.75rem;
  border-radius: 12px;
  font-size: 0.875rem;
}

.btn-primary {
  background: #667eea;
  color: white;
  border: none;
  padding: 0.5rem 1rem;
  border-radius: 4px;
  cursor: pointer;
}

.btn-primary:hover {
  background: #5568d3;
}

.btn-secondary {
  background: #95a5a6;
  color: white;
  border: none;
  padding: 0.5rem 1rem;
  border-radius: 4px;
  cursor: pointer;
}

.btn-secondary:hover {
  background: #7f8c8d;
}

.editor-container {
  flex: 1;
  display: flex;
  overflow: hidden;
}

.editor-wrapper {
  flex: 1;
  display: flex;
  flex-direction: column;
  background: white;
}

.quill-editor {
  flex: 1;
  display: flex;
  flex-direction: column;
}

.quill-editor :deep(.ql-editor) {
  flex: 1;
  font-size: 1.125rem;
  line-height: 1.8;
}

.quill-editor :deep(.ql-toolbar) {
  border: none;
  border-bottom: 1px solid #e0e0e0;
}

.quill-editor :deep(.ql-container) {
  border: none;
}

.version-panel {
  width: 300px;
  background: white;
  border-left: 1px solid #e0e0e0;
  padding: 1rem;
  overflow-y: auto;
}

.version-panel h3 {
  margin-bottom: 1rem;
  color: #2c3e50;
}

.empty-versions {
  text-align: center;
  color: #999;
  padding: 2rem;
}

.versions-list {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.version-item {
  padding: 0.75rem;
  border: 1px solid #e0e0e0;
  border-radius: 4px;
}

.version-info {
  display: flex;
  justify-content: space-between;
  margin-bottom: 0.5rem;
}

.version-number {
  font-weight: bold;
  color: #667eea;
}

.version-date {
  color: #999;
  font-size: 0.875rem;
}

.btn-rollback {
  background: #3498db;
  color: white;
  border: none;
  padding: 0.25rem 0.5rem;
  border-radius: 4px;
  cursor: pointer;
  font-size: 0.875rem;
}

.btn-rollback:hover {
  background: #2980b9;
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
  max-width: 450px;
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

.form-group input,
.form-group select {
  width: 100%;
  padding: 0.75rem;
  border: 1px solid #ddd;
  border-radius: 4px;
  font-size: 1rem;
}

.share-link-box {
  margin: 1rem 0;
  padding: 1rem;
  background: #f5f5f5;
  border-radius: 4px;
}

.share-link-box input {
  width: 100%;
  padding: 0.5rem;
  border: 1px solid #ddd;
  border-radius: 4px;
  margin: 0.5rem 0;
}

.btn-copy {
  background: #27ae60;
  color: white;
  border: none;
  padding: 0.5rem 1rem;
  border-radius: 4px;
  cursor: pointer;
}

.modal-actions {
  display: flex;
  justify-content: flex-end;
  gap: 1rem;
  margin-top: 1.5rem;
}

.connection-status {
  position: fixed;
  bottom: 1rem;
  left: 1rem;
  background: #3498db;
  color: white;
  padding: 0.5rem 1rem;
  border-radius: 4px;
}

.connection-error {
  position: fixed;
  bottom: 1rem;
  left: 1rem;
  background: #e74c3c;
  color: white;
  padding: 0.5rem 1rem;
  border-radius: 4px;
}
</style>
