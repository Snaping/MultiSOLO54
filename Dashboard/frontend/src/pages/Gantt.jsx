import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import api from '../services/api'
import wsService from '../services/websocket'
import Toast from '../components/Toast'

function Gantt() {
  const [tasks, setTasks] = useState([])
  const [loading, setLoading] = useState(true)
  const [toast, setToast] = useState(null)
  const [viewMode, setViewMode] = useState('week')

  useEffect(() => {
    loadTasks()
    wsService.connect()

    const unsubTaskUpdated = wsService.on('task_updated', () => loadTasks())
    const unsubTaskCreated = wsService.on('task_created', () => loadTasks())
    const unsubTaskDeleted = wsService.on('task_deleted', () => loadTasks())

    return () => {
      unsubTaskUpdated()
      unsubTaskCreated()
      unsubTaskDeleted()
    }
  }, [])

  const loadTasks = async () => {
    try {
      setLoading(true)
      const tasksData = await api.getTasks()
      const tasksWithDates = tasksData.filter(t => t.start_date || t.due_date)
      setTasks(tasksWithDates)
    } catch (error) {
      showToast('Failed to load tasks', 'error')
      console.error(error)
    } finally {
      setLoading(false)
    }
  }

  const showToast = (message, type = 'info') => {
    setToast({ message, type })
    setTimeout(() => setToast(null), 3000)
  }

  const getDateRange = () => {
    const today = new Date()
    const start = new Date(today)
    start.setDate(start.getDate() - 7)

    const end = new Date(today)
    end.setDate(end.getDate() + 60)

    return { start, end }
  }

  const generateDays = () => {
    const { start, end } = getDateRange()
    const days = []
    const current = new Date(start)

    while (current <= end) {
      days.push(new Date(current))
      current.setDate(current.getDate() + 1)
    }

    return days
  }

  const days = generateDays()
  const dayWidth = viewMode === 'day' ? 40 : viewMode === 'week' ? 20 : 10

  const getTaskPosition = (task) => {
    const { start: rangeStart, end: rangeEnd } = getDateRange()

    let taskStart = task.start_date ? new Date(task.start_date) : new Date()
    let taskEnd = task.due_date ? new Date(task.due_date) : new Date(taskStart.getTime() + 7 * 24 * 60 * 60 * 1000)

    if (taskEnd < taskStart) {
      taskEnd = new Date(taskStart.getTime() + 7 * 24 * 60 * 60 * 1000)
    }

    if (taskStart < rangeStart) taskStart = rangeStart
    if (taskEnd > rangeEnd) taskEnd = rangeEnd

    const leftDays = Math.floor((taskStart - rangeStart) / (24 * 60 * 60 * 1000))
    const durationDays = Math.ceil((taskEnd - taskStart) / (24 * 60 * 60 * 1000))

    return {
      left: leftDays * dayWidth,
      width: Math.max(durationDays * dayWidth, 40)
    }
  }

  const getTodayPosition = () => {
    const { start } = getDateRange()
    const today = new Date()
    const daysSinceStart = Math.floor((today - start) / (24 * 60 * 60 * 1000))
    return daysSinceStart * dayWidth
  }

  const isToday = (date) => {
    const today = new Date()
    return date.toDateString() === today.toDateString()
  }

  const isWeekend = (date) => {
    const day = date.getDay()
    return day === 0 || day === 6
  }

  const formatDate = (date) => {
    if (viewMode === 'month') {
      return date.getDate() === 1 ? date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : ''
    }
    if (viewMode === 'week') {
      return date.getDay() === 0 ? date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : date.getDate()
    }
    return date.getDate()
  }

  if (loading) {
    return <div className="loading">Loading...</div>
  }

  return (
    <div className="gantt-container">
      <div className="gantt-header">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <h2 className="gantt-title">Gantt View</h2>
            <p style={{ color: 'var(--text-light)', fontSize: '0.875rem', marginTop: '0.25rem' }}>
              Timeline view of tasks with dates
            </p>
          </div>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <div className="tabs" style={{ border: 'none', marginBottom: 0 }}>
              <button
                className={`tab ${viewMode === 'day' ? 'active' : ''}`}
                onClick={() => setViewMode('day')}
              >
                Day
              </button>
              <button
                className={`tab ${viewMode === 'week' ? 'active' : ''}`}
                onClick={() => setViewMode('week')}
              >
                Week
              </button>
              <button
                className={`tab ${viewMode === 'month' ? 'active' : ''}`}
                onClick={() => setViewMode('month')}
              >
                Month
              </button>
            </div>
            <Link to="/" className="btn btn-secondary">Back to Board</Link>
          </div>
        </div>
      </div>

      <div className="gantt-chart">
        <div style={{ display: 'flex', borderBottom: '1px solid var(--border)' }}>
          <div className="gantt-task-name" style={{ fontWeight: 600 }}>Task</div>
          <div style={{ flex: 1, display: 'flex', position: 'relative' }}>
            {days.map((day, index) => (
              <div
                key={index}
                style={{
                  width: dayWidth,
                  minWidth: dayWidth,
                  textAlign: 'center',
                  fontSize: '0.625rem',
                  padding: '0.25rem 0',
                  color: isToday(day) ? 'var(--primary)' : isWeekend(day) ? 'var(--text-light)' : 'var(--text)',
                  fontWeight: isToday(day) ? 600 : 400,
                  background: isToday(day) ? '#f0f9ff' : isWeekend(day) ? 'var(--background)' : 'transparent'
                }}
              >
                {formatDate(day)}
              </div>
            ))}
          </div>
        </div>

        {tasks.length === 0 ? (
          <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-light)' }}>
            No tasks with dates to display
          </div>
        ) : (
          tasks.map((task) => {
            const { left, width } = getTaskPosition(task)
            return (
              <div key={task.id} className="gantt-row">
                <div className="gantt-task-name" style={{ fontSize: '0.875rem' }}>
                  <span style={{
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                    display: 'block'
                  }}>
                    {task.title}
                  </span>
                </div>
                <div className="gantt-timeline" style={{ width: days.length * dayWidth }}>
                  <div
                    className={`gantt-bar priority-${task.priority}`}
                    style={{
                      left: `${left}px`,
                      width: `${width}px`
                    }}
                    title={`${task.title} (${task.start_date || 'No start'} - ${task.due_date || 'No due'})`}
                  >
                    <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {width > 60 ? task.title : ''}
                    </span>
                  </div>
                </div>
              </div>
            )
          })
        )}

        {tasks.length > 0 && (
          <div
            className="gantt-today"
            style={{ left: `calc(200px + ${getTodayPosition()}px)` }}
          />
        )}
      </div>

      {toast && <Toast message={toast.message} type={toast.type} />}

      <style>{`
        .gantt-timeline {
          display: flex;
          align-items: center;
        }
      `}</style>
    </div>
  )
}

export default Gantt