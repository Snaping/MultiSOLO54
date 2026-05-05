import { useState } from 'react'
import api from '../services/api'

function TaskModal({ task, boardId, columns, onClose, onSave, onDelete }) {
  const [formData, setFormData] = useState({
    title: task?.title || '',
    description: task?.description || '',
    priority: task?.priority || 'medium',
    due_date: task?.due_date || '',
    start_date: task?.start_date || '',
    column_id: task?.column_id || columns[0]?.id || '',
    labels: task?.labels || []
  })

  const [newSubtask, setNewSubtask] = useState('')
  const [subtasks, setSubtasks] = useState(task?.subtasks || [])
  const [comments, setComments] = useState(task?.comments || [])
  const [attachments, setAttachments] = useState(task?.attachments || [])
  const [newComment, setNewComment] = useState('')
  const [activeTab, setActiveTab] = useState('details')

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!formData.title.trim()) return
    await onSave(formData)
  }

  const handleAddSubtask = async () => {
    if (!newSubtask.trim() || !task) return
    try {
      const subtask = await api.createSubtask(task.id, { title: newSubtask })
      setSubtasks([...subtasks, subtask])
      setNewSubtask('')
    } catch (error) {
      console.error('Failed to add subtask:', error)
    }
  }

  const handleToggleSubtask = async (subtask) => {
    try {
      await api.updateSubtask(subtask.id, { completed: !subtask.completed })
      setSubtasks(subtasks.map(s =>
        s.id === subtask.id ? { ...s, completed: !s.completed } : s
      ))
    } catch (error) {
      console.error('Failed to toggle subtask:', error)
    }
  }

  const handleDeleteSubtask = async (subtaskId) => {
    try {
      await api.deleteSubtask(subtaskId)
      setSubtasks(subtasks.filter(s => s.id !== subtaskId))
    } catch (error) {
      console.error('Failed to delete subtask:', error)
    }
  }

  const handleAddComment = async () => {
    if (!newComment.trim() || !task) return
    try {
      const comment = await api.createComment(task.id, {
        author: 'Current User',
        content: newComment
      })
      setComments([comment, ...comments])
      setNewComment('')
    } catch (error) {
      console.error('Failed to add comment:', error)
    }
  }

  const handleFileUpload = async (e) => {
    const file = e.target.files[0]
    if (!file || !task) return

    try {
      const attachment = await api.createAttachment(task.id, file)
      setAttachments([...attachments, attachment])
    } catch (error) {
      console.error('Failed to upload file:', error)
    }
  }

  const handleDeleteAttachment = async (attachmentId) => {
    try {
      await api.deleteAttachment(attachmentId)
      setAttachments(attachments.filter(a => a.id !== attachmentId))
    } catch (error) {
      console.error('Failed to delete attachment:', error)
    }
  }

  const formatFileSize = (bytes) => {
    if (bytes < 1024) return bytes + ' B'
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB'
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB'
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal task-detail-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3 className="modal-title">{task ? 'Edit Task' : 'Create Task'}</h3>
          <button className="modal-close" onClick={onClose}>&times;</button>
        </div>

        <div className="modal-body">
          {task && (
            <div className="tabs">
              <button
                className={`tab ${activeTab === 'details' ? 'active' : ''}`}
                onClick={() => setActiveTab('details')}
              >
                Details
              </button>
              <button
                className={`tab ${activeTab === 'subtasks' ? 'active' : ''}`}
                onClick={() => setActiveTab('subtasks')}
              >
                Subtasks ({subtasks.length})
              </button>
              <button
                className={`tab ${activeTab === 'comments' ? 'active' : ''}`}
                onClick={() => setActiveTab('comments')}
              >
                Comments ({comments.length})
              </button>
              <button
                className={`tab ${activeTab === 'attachments' ? 'active' : ''}`}
                onClick={() => setActiveTab('attachments')}
              >
                Attachments ({attachments.length})
              </button>
            </div>
          )}

          {activeTab === 'details' && (
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label className="form-label">Title</label>
                <input
                  type="text"
                  className="form-input"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  placeholder="Task title"
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea
                  className="form-textarea"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Add a description..."
                  rows={4}
                />
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Priority</label>
                  <select
                    className="form-select"
                    value={formData.priority}
                    onChange={(e) => setFormData({ ...formData, priority: e.target.value })}
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Column</label>
                  <select
                    className="form-select"
                    value={formData.column_id}
                    onChange={(e) => setFormData({ ...formData, column_id: e.target.value })}
                  >
                    {columns.map(col => (
                      <option key={col.id} value={col.id}>{col.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Start Date</label>
                  <input
                    type="date"
                    className="form-input"
                    value={formData.start_date}
                    onChange={(e) => setFormData({ ...formData, start_date: e.target.value })}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Due Date</label>
                  <input
                    type="date"
                    className="form-input"
                    value={formData.due_date}
                    onChange={(e) => setFormData({ ...formData, due_date: e.target.value })}
                  />
                </div>
              </div>

              <div className="modal-footer" style={{ padding: 0, border: 'none', marginTop: '1rem' }}>
                <button type="button" className="btn btn-secondary" onClick={onClose}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  {task ? 'Save Changes' : 'Create Task'}
                </button>
              </div>
            </form>
          )}

          {task && activeTab === 'subtasks' && (
            <div className="detail-section">
              <div className="subtask-list">
                {subtasks.map(subtask => (
                  <div key={subtask.id} className="subtask-item">
                    <input
                      type="checkbox"
                      className="subtask-checkbox"
                      checked={subtask.completed}
                      onChange={() => handleToggleSubtask(subtask)}
                    />
                    <span className={`subtask-title ${subtask.completed ? 'completed' : ''}`}>
                      {subtask.title}
                    </span>
                    <button
                      className="subtask-delete"
                      onClick={() => handleDeleteSubtask(subtask.id)}
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
              <div className="add-subtask">
                <input
                  type="text"
                  placeholder="Add subtask..."
                  value={newSubtask}
                  onChange={(e) => setNewSubtask(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && handleAddSubtask()}
                />
                <button className="btn btn-primary" onClick={handleAddSubtask}>Add</button>
              </div>
            </div>
          )}

          {task && activeTab === 'comments' && (
            <div className="detail-section">
              <div className="comment-list">
                {comments.map(comment => (
                  <div key={comment.id} className="comment-item">
                    <div className="comment-header">
                      <span className="comment-author">{comment.author}</span>
                      <span className="comment-time">
                        {new Date(comment.created_at).toLocaleString()}
                      </span>
                    </div>
                    <p className="comment-content">{comment.content}</p>
                  </div>
                ))}
              </div>
              <div className="add-comment">
                <input
                  type="text"
                  placeholder="Add a comment..."
                  value={newComment}
                  onChange={(e) => setNewComment(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && handleAddComment()}
                />
                <button className="btn btn-primary" onClick={handleAddComment}>Post</button>
              </div>
            </div>
          )}

          {task && activeTab === 'attachments' && (
            <div className="detail-section">
              <div className="attachment-list">
                {attachments.map(attachment => (
                  <div key={attachment.id} className="attachment-item">
                    <div className="attachment-icon">
                      {attachment.mime_type?.split('/')[1]?.substring(0, 3).toUpperCase() || 'FILE'}
                    </div>
                    <span className="attachment-name">{attachment.original_name}</span>
                    <span className="attachment-size">{formatFileSize(attachment.size || 0)}</span>
                    <button
                      className="subtask-delete"
                      onClick={() => handleDeleteAttachment(attachment.id)}
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
              <div style={{ marginTop: '1rem' }}>
                <input
                  type="file"
                  id="file-upload"
                  style={{ display: 'none' }}
                  onChange={handleFileUpload}
                />
                <label htmlFor="file-upload" className="btn btn-secondary" style={{ cursor: 'pointer' }}>
                  Upload File
                </label>
              </div>
            </div>
          )}
        </div>

        {task && onDelete && (
          <div style={{ padding: '1rem 1.5rem', borderTop: '1px solid var(--border)' }}>
            <button className="btn btn-danger" onClick={onDelete}>
              Delete Task
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

export default TaskModal