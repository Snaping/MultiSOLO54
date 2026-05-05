import { Routes, Route } from 'react-router-dom'
import Board from './pages/Board'
import Gantt from './pages/Gantt'
import NotificationBell from './components/NotificationBell'
import './index.css'

function App() {
  return (
    <div className="app">
      <header className="app-header">
        <div className="header-left">
          <h1>Task Kanban</h1>
        </div>
        <div className="header-right">
          <NotificationBell />
        </div>
      </header>
      <main className="app-main">
        <Routes>
          <Route path="/" element={<Board />} />
          <Route path="/board/:id" element={<Board />} />
          <Route path="/gantt" element={<Gantt />} />
        </Routes>
      </main>
    </div>
  )
}

export default App