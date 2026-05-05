const API_BASE = '/api';

async function request(endpoint, options = {}) {
  const response = await fetch(`${API_BASE}${endpoint}`, {
    headers: {
      'Content-Type': 'application/json',
      ...options.headers
    },
    ...options
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Request failed' }));
    throw new Error(error.error || 'Request failed');
  }

  return response.json();
}

export const api = {
  getBoards: () => request('/boards'),

  getBoard: (id) => request(`/boards/${id}`),

  createBoard: (data) => request('/boards', {
    method: 'POST',
    body: JSON.stringify(data)
  }),

  updateBoard: (id, data) => request(`/boards/${id}`, {
    method: 'PUT',
    body: JSON.stringify(data)
  }),

  deleteBoard: (id) => request(`/boards/${id}`, { method: 'DELETE' }),

  createColumn: (boardId, data) => request(`/boards/${boardId}/columns`, {
    method: 'POST',
    body: JSON.stringify(data)
  }),

  updateColumn: (id, data) => request(`/columns/${id}`, {
    method: 'PUT',
    body: JSON.stringify(data)
  }),

  deleteColumn: (id) => request(`/columns/${id}`, { method: 'DELETE' }),

  getTasks: (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return request(`/tasks${query ? `?${query}` : ''}`);
  },

  getTask: (id) => request(`/tasks/${id}`),

  createTask: (data) => request('/tasks', {
    method: 'POST',
    body: JSON.stringify(data)
  }),

  updateTask: (id, data) => request(`/tasks/${id}`, {
    method: 'PUT',
    body: JSON.stringify(data)
  }),

  deleteTask: (id) => request(`/tasks/${id}`, { method: 'DELETE' }),

  moveTask: (id, data) => request(`/tasks/${id}/move`, {
    method: 'POST',
    body: JSON.stringify(data)
  }),

  getSubtasks: (taskId) => request(`/tasks/${taskId}/subtasks`),

  createSubtask: (taskId, data) => request(`/tasks/${taskId}/subtasks`, {
    method: 'POST',
    body: JSON.stringify(data)
  }),

  updateSubtask: (id, data) => request(`/subtasks/${id}`, {
    method: 'PUT',
    body: JSON.stringify(data)
  }),

  deleteSubtask: (id) => request(`/subtasks/${id}`, { method: 'DELETE' }),

  getComments: (taskId) => request(`/tasks/${taskId}/comments`),

  createComment: (taskId, data) => request(`/tasks/${taskId}/comments`, {
    method: 'POST',
    body: JSON.stringify(data)
  }),

  updateComment: (id, data) => request(`/comments/${id}`, {
    method: 'PUT',
    body: JSON.stringify(data)
  }),

  deleteComment: (id) => request(`/comments/${id}`, { method: 'DELETE' }),

  getAttachments: (taskId) => request(`/tasks/${taskId}/attachments`),

  createAttachment: async (taskId, file) => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('original_name', file.name);
    formData.append('mime_type', file.type);
    formData.append('size', file.size);

    const response = await fetch(`${API_BASE}/tasks/${taskId}/attachments`, {
      method: 'POST',
      body: formData
    });

    if (!response.ok) {
      throw new Error('Upload failed');
    }

    return response.json();
  },

  deleteAttachment: (id) => request(`/attachments/${id}`, { method: 'DELETE' }),

  getNotifications: (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return request(`/notifications${query ? `?${query}` : ''}`);
  },

  markNotificationRead: (id) => request(`/notifications/${id}/read`, { method: 'PUT' }),

  markAllNotificationsRead: (userId) => request('/notifications/read-all', {
    method: 'PUT',
    body: JSON.stringify({ user_id: userId })
  }),

  deleteNotification: (id) => request(`/notifications/${id}`, { method: 'DELETE' }),

  getUnreadCount: (userId) => {
    const query = userId ? `?user_id=${userId}` : '';
    return request(`/notifications/unread-count${query}`);
  }
};

export default api;