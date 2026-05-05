import Database from 'better-sqlite3';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { v4 as uuidv4 } from 'uuid';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

let db;

export function initDatabase() {
  db = new Database(join(__dirname, 'kanban.db'));
  db.pragma('journal_mode = WAL');

  db.exec(`
    CREATE TABLE IF NOT EXISTS boards (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      description TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS columns (
      id TEXT PRIMARY KEY,
      board_id TEXT NOT NULL,
      name TEXT NOT NULL,
      position INTEGER NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (board_id) REFERENCES boards(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS tasks (
      id TEXT PRIMARY KEY,
      column_id TEXT NOT NULL,
      board_id TEXT NOT NULL,
      title TEXT NOT NULL,
      description TEXT,
      position INTEGER NOT NULL,
      priority TEXT DEFAULT 'medium',
      due_date TEXT,
      start_date TEXT,
      assignee TEXT,
      labels TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (column_id) REFERENCES columns(id) ON DELETE CASCADE,
      FOREIGN KEY (board_id) REFERENCES boards(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS subtasks (
      id TEXT PRIMARY KEY,
      task_id TEXT NOT NULL,
      title TEXT NOT NULL,
      completed INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (task_id) REFERENCES tasks(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS comments (
      id TEXT PRIMARY KEY,
      task_id TEXT NOT NULL,
      author TEXT NOT NULL,
      content TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (task_id) REFERENCES tasks(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS attachments (
      id TEXT PRIMARY KEY,
      task_id TEXT NOT NULL,
      filename TEXT NOT NULL,
      original_name TEXT NOT NULL,
      mime_type TEXT,
      size INTEGER,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (task_id) REFERENCES tasks(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS notifications (
      id TEXT PRIMARY KEY,
      user_id TEXT,
      type TEXT NOT NULL,
      title TEXT NOT NULL,
      message TEXT,
      task_id TEXT,
      read INTEGER DEFAULT 0,
      email_sent INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      avatar TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);

  const boardCount = db.prepare('SELECT COUNT(*) as count FROM boards').get();
  if (boardCount.count === 0) {
    const boardId = uuidv4();

    db.prepare('INSERT INTO boards (id, name, description) VALUES (?, ?, ?)').run(
      boardId,
      'Project Alpha',
      'Main project board'
    );

    const columns = ['Backlog', 'To Do', 'In Progress', 'Review', 'Done'];
    const colIds = [];
    columns.forEach((name, index) => {
      const colId = uuidv4();
      colIds.push(colId);
      db.prepare('INSERT INTO columns (id, board_id, name, position) VALUES (?, ?, ?, ?)').run(
        colId,
        boardId,
        name,
        index
      );
    });

    const taskTitles = [
      { title: 'Setup project structure', col: 0, priority: 'high' },
      { title: 'Design database schema', col: 0, priority: 'high' },
      { title: 'Implement user authentication', col: 1, priority: 'high' },
      { title: 'Create API endpoints', col: 1, priority: 'medium' },
      { title: 'Build kanban board UI', col: 2, priority: 'high' },
      { title: 'Implement drag and drop', col: 2, priority: 'high' },
      { title: 'Add WebSocket support', col: 3, priority: 'medium' },
      { title: 'Write documentation', col: 4, priority: 'low' }
    ];

    taskTitles.forEach((task, index) => {
      const taskId = uuidv4();
      db.prepare(
        'INSERT INTO tasks (id, column_id, board_id, title, priority, position) VALUES (?, ?, ?, ?, ?, ?)'
      ).run(taskId, colIds[task.col], boardId, task.title, task.priority, index);
    });
  }

  console.log('Database initialized');
}

export function getDb() {
  return db;
}