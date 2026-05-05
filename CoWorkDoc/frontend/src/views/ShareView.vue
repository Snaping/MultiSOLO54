<template>
  <div class="share-view">
    <div v-if="loading" class="loading">加载中...</div>
    <div v-else-if="error" class="error">
      <p>{{ error }}</p>
      <router-link to="/login">前往登录</router-link>
    </div>
    <div v-else class="share-content">
      <h1>{{ document.title }}</h1>
      <div ref="quillEditor" class="quill-editor"></div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted } from 'vue'
import { useRoute } from 'vue-router'
import Quill from 'quill'
import 'quill/dist/quill.snow.css'
import { documentAPI } from '../services/api'

const route = useRoute()

const quillEditor = ref(null)
let quill = null

const document = ref({ id: null, title: '', content: '' })
const loading = ref(true)
const error = ref(null)

let ws = null

const loadSharedDocument = async () => {
  try {
    const token = localStorage.getItem('token')
    const response = await documentAPI.get(route.params.token)
    document.value = response.data
    loading.value = false

    if (quillEditor.value) {
      quill = new Quill(quillEditor.value, {
        theme: 'snow',
        readOnly: true,
        modules: {
          toolbar: false
        }
      })

      if (document.value.content) {
        quill.setText(document.value.content)
      }
    }
  } catch (err) {
    error.value = '无法访问此文档，请确认链接是否有效'
    loading.value = false
  }
}

onMounted(() => {
  loadSharedDocument()
})

onUnmounted(() => {
  if (ws) ws.close()
})
</script>

<style scoped>
.share-view {
  max-width: 1200px;
  margin: 0 auto;
  padding: 2rem;
}

.loading, .error {
  text-align: center;
  padding: 3rem;
}

.error a {
  color: #667eea;
}

.share-content h1 {
  margin-bottom: 1.5rem;
  color: #2c3e50;
}

.quill-editor {
  background: white;
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.quill-editor :deep(.ql-editor) {
  font-size: 1.125rem;
  line-height: 1.8;
}

.quill-editor :deep(.ql-toolbar) {
  display: none;
}
</style>
