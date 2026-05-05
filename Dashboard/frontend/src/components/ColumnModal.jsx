import { useState } from 'react'

function ColumnModal({ column, onClose, onSave, onDelete }) {
  const [name, setName] = useState(column?.name || '')
  const [position, setPosition] = useState(column?.position || 0)

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!name.trim()) return
    await onSave({ name, position })
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3 className="modal-title">{column ? 'Edit Column' : 'Create Column'}</h3>
          <button className="modal-close" onClick={onClose}>&times;</button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            <div className="form-group">
              <label className="form-label">Column Name</label>
              <input
                type="text"
                className="form-input"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Enter column name"
                required
              />
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary">
              {column ? 'Save' : 'Create'}
            </button>
          </div>
        </form>

        {column && onDelete && (
          <div style={{ padding: '0 1.5rem 1.5rem' }}>
            <button
              className="btn btn-danger"
              onClick={onDelete}
              style={{ width: '100%' }}
            >
              Delete Column
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

export default ColumnModal