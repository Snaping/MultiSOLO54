import axios from 'axios'

const API_BASE = '/api'

const api = axios.create({
  baseURL: API_BASE,
  headers: {
    'Content-Type': 'application/json'
  }
})

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

export const documentAPI = {
  list(page = 1, pageSize = 10, search = '') {
    return api.get('/documents', { params: { page, page_size: pageSize, search } })
  },

  get(id) {
    return api.get(`/documents/${id}`)
  },

  create(data) {
    return api.post('/documents', data)
  },

  update(id, data) {
    return api.put(`/documents/${id}`, data)
  },

  delete(id) {
    return api.delete(`/documents/${id}`)
  }
}

export const versionAPI = {
  list(documentId) {
    return api.get(`/documents/${documentId}/versions`)
  },

  create(documentId, data) {
    return api.post(`/documents/${documentId}/versions`, data)
  },

  get(documentId, versionId) {
    return api.get(`/documents/${documentId}/versions/${versionId}`)
  },

  rollback(documentId, versionId) {
    return api.post(`/documents/${documentId}/versions/${versionId}/rollback`)
  }
}

export const permissionAPI = {
  list(documentId) {
    return api.get(`/documents/${documentId}/permissions`)
  },

  add(documentId, data) {
    return api.post(`/documents/${documentId}/permissions`, data)
  },

  update(documentId, permissionId, data) {
    return api.put(`/documents/${documentId}/permissions/${permissionId}`, data)
  },

  delete(documentId, permissionId) {
    return api.delete(`/documents/${documentId}/permissions/${permissionId}`)
  },

  createShare(documentId, data) {
    return api.post(`/documents/${documentId}/permissions/share`, data)
  },

  listShares(documentId) {
    return api.get(`/documents/${documentId}/permissions/shares`)
  }
}

export default api
