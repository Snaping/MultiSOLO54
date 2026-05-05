import { useState, useEffect } from 'react'
import { DragDropContext, Droppable, Draggable } from '@hello-pangea/dnd'
import { useParams, Link } from 'react-router-dom'
import api from '../services/api'
import wsService from '../services/websocket'
import Toast from '../components/Toast'
import TaskModal from '../components/TaskModal'
import ColumnModal from '../components/ColumnModal'

function Board() {
  const { id } = useParams()
  const [board, setBoard] = useState(null)
  const [loading, setLoading] = useState(true)
  const [toast, setToast] = useState(null)
  const [selectedTask, setSelectedTask] = useState(null)
  const [showTaskModal, setShowTaskModal] = useState(false)
  const [showColumnModal, setShowColumnModal] = useState(false)
  const [editingColumn, setEditingColumn] = useState(null)

  useEffect(() => {
    loadBoard()
    wsService.connect()

    const unsubConnected = wsService.on('connected', () => {
      showToast('Connected to server', 'success')
    })

    const unsubTaskCreated = wsService.on('task_created', () => {
      loadBoard()
    })

    const unsubTaskMoved = wsService.on('task_moved', () => {
      loadBoard()
    })

    const unsubTaskUpdated = wsService.on('task_updated', () => {
      loadBoard()
    })

    const unsubTaskDeleted = wsService.on('task_deleted', () => {
      loadBoard()
    })

    const unsubColumnCreated = wsService.on('column_created', () => {
      loadBoard()
    })

    const unsubColumnUpdated = wsService.on('column_updated', () => {
      loadBoard()
    })

    const unsubColumnDeleted = wsService.on('column_deleted', () => {
      loadBoard()
    })

    return () => {
      unsubConnected()
      unsubTaskCreated()
      unsubTaskMoved()
      unsubTaskUpdated()
      unsubTaskDeleted()
      unsubColumnCreated()
      unsubColumnUpdated()
      unsubColumnDeleted()
    }
  }, [id])

  const loadBoard = async () => {
    try {
      setLoading(true)
      const boards = await api.getBoards()
      const boardId = id || boards[0]?.id

      if (boardId) {
        const boardData = await api.getBoard(boardId)
        setBoard(boardData)
      }
    } catch (error) {
      showToast('Failed to load board', 'error')
      console.error(error)
    } finally {
      setLoading(false)
    }
  }

  const showToast = (message, type = 'info') => {
    setToast({ message, type })
    setTimeout(() => setToast(null), 3000)
  }

  const handleDragEnd = async (result) => {
    const { destination, source, draggableId } = result

    if (!destination) return
    if (destination.droppableId === source.droppableId && destination.index === source.index) return

    const sourceColumn = board.columns.find(col => col.id === source.droppableId)
    const destColumn = board.columns.find(col => col.id === destination.droppableId)

    const sourceTasks = Array.from(sourceColumn.tasks)
    const [movedTask] = sourceTasks.splice(source.index, 1)

    if (source.droppableId === destination.droppableId) {
      sourceTasks.splice(destination.index, 0, movedTask)

      setBoard(prev => ({
        ...prev,
        columns: prev.columns.map(col =>
          col.id === source.droppableId ? { ...col, tasks: sourceTasks } : col
        )
      }))

      try {
        await api.moveTask(draggableId, {
          column_id: destination.droppableId,
          position: destination.index
        })
      } catch (error) {
        showToast('Failed to move task', 'error')
        loadBoard()
      }
    } else {
      const destTasks = Array.from(destColumn.tasks)
      destTasks.splice(destination.index, 0, movedTask)

      setBoard(prev => ({
        ...prev,
        columns: prev.columns.map(col =>
          col.id === source.droppableId ? { ...col, tasks: sourceTasks } :
          col.id === destination.droppableId ? { ...col, tasks: destTasks } : col
        )
      }))

      try {
        await api.moveTask(draggableId, {
          column_id: destination.droppableId,
          position: destination.index
        })
      } catch (error) {
        showToast('Failed to move task', 'error')
        loadBoard()
      }
    }
  }

  const handleCreateTask = async (columnId, taskData) => {
    try {
      await api.createTask({
        ...taskData,
        column_id: columnId,
        board_id: board.id
      })
      showToast('Task created', 'success')
      loadBoard()
    } catch (error) {
      showToast('Failed to create task', 'error')
      throw error
    }
  }

  const handleUpdateTask = async (taskId, taskData) => {
    try {
      await api.updateTask(taskId, taskData)
      showToast('Task updated', 'success')
      loadBoard()
    } catch (error) {
      showToast('Failed to update task', 'error')
      throw error
    }
  }

  const handleDeleteTask = async (taskId) => {
    try {
      await api.deleteTask(taskId)
      showToast('Task deleted', 'success')
      loadBoard()
    } catch (error) {
      showToast('Failed to delete task', 'error')
    }
  }

  const handleCreateColumn = async (data) => {
    try {
      await api.createColumn(board.id, data)
      showToast('Column created', 'success')
      loadBoard()
    } catch (error) {
      showToast('Failed to create column', 'error')
    }
  }

  const handleUpdateColumn = async (columnId, data) => {
    try {
      await api.updateColumn(columnId, data)
      showToast('Column updated', 'success')
      loadBoard()
    } catch (error) {
      showToast('Failed to update column', 'error')
    }
  }

  const handleDeleteColumn = async (columnId) => {
    try {
      await api.deleteColumn(columnId)
      showToast('Column deleted', 'success')
      loadBoard()
    } catch (error) {
      showToast('Failed to delete column', 'error')
    }
  }

  const openTaskModal = (task = null, columnId = null) => {
    setSelectedTask(task ? { ...task, column_id: task.column_id || columnId } : null)
    setShowTaskModal(true)
  }

  const getPriorityColor = (priority) => {
    switch (priority) {
      case 'high': return '#ef4444'
      case 'medium': return '#f59e0b'
      case 'low': return '#22c55e'
      default: return '#64748b'
    }
  }

  const formatDueDate = (date) => {
    if (!date) return null
    const d = new Date(date)
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    const tomorrow = new Date(today)
    tomorrow.setDate(tomorrow.getDate() + 1)
    const taskDate = new Date(d)
    taskDate.setHours(0, 0, 0, 0)

    if (taskDate < today) return { text: 'Overdue', color: '#ef4444' }
    if (taskDate.getTime() === today.getTime()) return { text: 'Today', color: '#f59e0b' }
    if (taskDate.getTime() === tomorrow.getTime()) return { text: 'Tomorrow', color: '#f59e0b' }
    return { text: d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }), color: '#64748b' }
  }

  if (loading) {
    return <div className="loading">Loading board...</div>
  }

  if (!board) {
    return <div className="loading">No board found. Please create a board.</div>
  }

  return (
    <div className="board-container">
      <div className="board-header">
        <div>
          <h2 className="board-title">{board.name}</h2>
          <p className="board-description">{board.description}</p>
        </div>
        <div className="board-actions">
          <Link to="/gantt" className="btn btn-secondary">📊 Gantt View</Link>
          <button className="btn btn-primary" onClick={() => setShowColumnModal(true)}>
            + Add Column
          </button>
        </div>
      </div>

      <DragDropContext onDragEnd={handleDragEnd}>
        <Droppable droppableId="board" direction="horizontal" type="column">
          {(provided) => (
            <div
              className="kanban-board"
              ref={provided.innerRef}
              {...provided.droppableProps}
            >
              {board.columns.map((column, index) => (
                <Draggable key={column.id} draggableId={column.id} index={index}>
                  {(provided, snapshot) => (
                    <div
                      ref={provided.innerRef}
                      {...provided.draggableProps}
                      className={`column ${snapshot.isDragging ? 'column-dragging' : ''}`}
                    >
                      <div className="column-header" {...provided.dragHandleProps}>
                        <div className="column-title">
                          <span className="column-dot" style={{ background: getColumnColor(index) }} />
                          {column.name}
                          <span className="column-count">{column.tasks.length}</span>
                        </div>
                        <div className="column-actions">
                          <button
                            className="btn-icon"
                            onClick={() => {
                              setEditingColumn(column)
                              setShowColumnModal(true)
                            }}
                            title="Edit column"
                          >
                            ✏️
                          </button>
                        </div>
                      </div>

                      <Droppable droppableId={column.id} type="task">
                        {(provided, snapshot) => (
                          <div
                            ref={provided.innerRef}
                            {...provided.droppableProps}
                            className={`column-tasks ${snapshot.isDraggingOver ? 'drag-over' : ''}`}
                          >
                            {column.tasks.length === 0 && (
                              <div className="empty-column">
                                <span>No tasks</span>
                              </div>
                            )}
                            {column.tasks.map((task, taskIndex) => {
                              const dueInfo = formatDueDate(task.due_date)
                              const completedSubtasks = task.subtasks?.filter(s => s.completed).length || 0
                              const totalSubtasks = task.subtasks?.length || 0

                              return (
                                <Draggable key={task.id} draggableId={task.id} index={taskIndex}>
                                  {(provided, snapshot) => (
                                    <div
                                      ref={provided.innerRef}
                                      {...provided.draggableProps}
                                      {...provided.dragHandleProps}
                                      className={`task-card ${snapshot.isDragging ? 'task-dragging' : ''}`}
                                      onClick={() => openTaskModal(task)}
                                    >
                                      <div className="task-card-header">
                                        <span className="task-title">{task.title}</span>
                                        <span
                                          className="priority-dot"
                                          style={{ background: getPriorityColor(task.priority) }}
                                          title={`${task.priority} priority`}
                                        />
                                      </div>

                                      {task.description && (
                                        <p className="task-description">
                                          {task.description.substring(0, 80)}
                                          {task.description.length > 80 ? '...' : ''}
                                        </p>
                                      )}

                                      <div className="task-meta">
                                        {dueInfo && (
                                          <span className="task-meta-item" style={{ color: dueInfo.color }}>
                                            📅 {dueInfo.text}
                                          </span>
                                        )}
                                        {totalSubtasks > 0 && (
                                          <span className="task-meta-item">
                                            ✓ {completedSubtasks}/{totalSubtasks}
                                          </span>
                                        )}
                                        {task.comment_count > 0 && (
                                          <span className="task-meta-item">
                                            💬 {task.comment_count}
                                          </span>
                                        )}
                                        {task.attachment_count > 0 && (
                                          <span className="task-meta-item">
                                            📎 {task.attachment_count}
                                          </span>
                                        )}
                                      </div>

                                      {task.labels && task.labels.length > 0 && (
                                        <div className="task-labels">
                                          {task.labels.slice(0, 3).map((label, i) => (
                                            <span key={i} className="label" style={{ background: label.color || '#e2e8f0' }}>
                                              {label.text}
                                            </span>
                                          ))}
                                        </div>
                                      )}
                                    </div>
                                  )}
                                </Draggable>
                              )
                            })}
                            {provided.placeholder}
                          </div>
                        )}
                      </Droppable>

                      <div className="column-footer">
                        <button
                          className="add-task-btn"
                          onClick={() => openTaskModal(null, column.id)}
                        >
                          + Add Task
                        </button>
                      </div>
                    </div>
                  )}
                </Draggable>
              ))}
              {provided.placeholder}
            </div>
          )}
        </Droppable>
      </DragDropContext>

      {showTaskModal && (
        <TaskModal
          task={selectedTask}
          boardId={board.id}
          columns={board.columns}
          onClose={() => {
            setShowTaskModal(false)
            setSelectedTask(null)
          }}
          onSave={async (taskData) => {
            if (selectedTask) {
              await handleUpdateTask(selectedTask.id, taskData)
            } else {
              await handleCreateTask(selectedTask?.column_id || board.columns[0]?.id, taskData)
            }
            setShowTaskModal(false)
            setSelectedTask(null)
          }}
          onDelete={selectedTask ? () => handleDeleteTask(selectedTask.id) : null}
        />
      )}

      {showColumnModal && (
        <ColumnModal
          column={editingColumn}
          onClose={() => {
            setShowColumnModal(false)
            setEditingColumn(null)
          }}
          onSave={async (data) => {
            if (editingColumn) {
              await handleUpdateColumn(editingColumn.id, data)
            } else {
              await handleCreateColumn(data)
            }
            setShowColumnModal(false)
            setEditingColumn(null)
          }}
          onDelete={editingColumn ? () => handleDeleteColumn(editingColumn.id) : null}
        />
      )}

      {toast && <Toast message={toast.message} type={toast.type} />}

      <style>{`
        .column-dragging {
          opacity: 0.8;
          box-shadow: 0 8px 24px rgba(0, 0, 0, 0.15);
        }
        .task-dragging {
          box-shadow: 0 8px 24px rgba(0, 0, 0, 0.2);
          transform: rotate(2deg);
        }
        .column-dot {
          width: 8px;
          height: 8px;
          border-radius: 50%;
          display: inline-block;
        }
        .btn-icon {
          background: none;
          border: none;
          cursor: pointer;
          padding: 0.25rem;
          font-size: 0.875rem;
          opacity: 0.6;
          transition: opacity 0.2s;
        }
        .btn-icon:hover {
          opacity: 1;
        }
        .empty-column {
          text-align: center;
          padding: 2rem 1rem;
          color: var(--text-light);
          font-size: 0.875rem;
        }
        .task-description {
          font-size: 0.75rem;
          color: var(--text-light);
          margin: 0.5rem 0;
          line-height: 1.4;
        }
        .priority-dot {
          width: 8px;
          height: 8px;
          border-radius: 50%;
          flex-shrink: 0;
        }
        .column-footer {
          padding: 0.5rem;
          border-top: 1px solid var(--border);
        }
        .column-actions {
          display: flex;
          gap: 0.25rem;
        }
        .column-tasks.drag-over {
          background: linear-gradient(180deg, rgba(37, 99, 235, 0.1) 0%, rgba(37, 99, 235, 0.05) 100%);
        }
      `}</style>
    </div>
  )
}

function getColumnColor(index) {
  const colors = ['#6366f1', '#8b5cf6', '#ec4899', '#f59e0b', '#10b981', '#3b82f6']
  return colors[index % colors.length]
}

export default Board