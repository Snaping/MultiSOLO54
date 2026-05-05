import express from 'express';
import { v4 as uuidv4 } from 'uuid';
import { getDb } from '../db.js';
import { broadcast } from '../websocket.js';
import { sendTaskNotification } from '../email.js';

const router = express.Router();

router.get('/boards', (req, res) => {
  try {
    const db = getDb();
    const boards = db.prepare('SELECT * FROM boards ORDER BY created_at DESC').all();
    res.json(boards);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/boards/:id', (req, res) => {
  try {
    const db = getDb();
    const board = db.prepare('SELECT * FROM boards WHERE id = ?').get(req.params.id);

    if (!board) {
      return res.status(404).json({ error: 'Board not found' });
    }

    const columns = db.prepare('SELECT * FROM columns WHERE board_id = ? ORDER BY position').all(req.params.id);

    const tasks = db.prepare('SELECT * FROM tasks WHERE board_id = ? ORDER BY position').all(req.params.id);

    const tasksWithDetails = tasks.map(task => {
      const subtasks = db.prepare('SELECT * FROM subtasks WHERE task_id = ?').all(task.id);
      const comments = db.prepare('SELECT * FROM comments WHERE task_id = ? ORDER BY created_at DESC LIMIT 5').all(task.id);
      const attachments = db.prepare('SELECT * FROM attachments WHERE task_id = ?').all(task.id);

      return {
        ...task,
        subtasks,
        comments,
        attachments,
        labels: task.labels ? JSON.parse(task.labels) : []
      };
    });

    const columnsWithTasks = columns.map(col => ({
      ...col,
      tasks: tasksWithDetails.filter(t => t.column_id === col.id)
    }));

    res.json({
      ...board,
      columns: columnsWithTasks
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/boards', (req, res) => {
  try {
    const db = getDb();
    const { name, description } = req.body;
    const id = uuidv4();

    db.prepare('INSERT INTO boards (id, name, description) VALUES (?, ?, ?)').run(id, name, description || '');

    const defaultColumns = ['To Do', 'In Progress', 'Done'];
    defaultColumns.forEach((colName, index) => {
      db.prepare('INSERT INTO columns (id, board_id, name, position) VALUES (?, ?, ?, ?)').run(
        uuidv4(), id, colName, index
      );
    });

    const board = db.prepare('SELECT * FROM boards WHERE id = ?').get(id);
    const columns = db.prepare('SELECT * FROM columns WHERE board_id = ? ORDER BY position').all(id);

    broadcast('board_created', { board, columns });

    res.status(201).json({ ...board, columns });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.put('/boards/:id', (req, res) => {
  try {
    const db = getDb();
    const { name, description } = req.body;

    db.prepare('UPDATE boards SET name = ?, description = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?')
      .run(name, description, req.params.id);

    const board = db.prepare('SELECT * FROM boards WHERE id = ?').get(req.params.id);
    broadcast('board_updated', board);

    res.json(board);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.delete('/boards/:id', (req, res) => {
  try {
    const db = getDb();
    db.prepare('DELETE FROM boards WHERE id = ?').run(req.params.id);
    broadcast('board_deleted', { id: req.params.id });
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/boards/:id/columns', (req, res) => {
  try {
    const db = getDb();
    const { name } = req.body;
    const id = uuidv4();

    const maxPos = db.prepare('SELECT MAX(position) as max FROM columns WHERE board_id = ?').get(req.params.id);
    const position = (maxPos.max || 0) + 1;

    db.prepare('INSERT INTO columns (id, board_id, name, position) VALUES (?, ?, ?, ?)')
      .run(id, req.params.id, name, position);

    const column = db.prepare('SELECT * FROM columns WHERE id = ?').get(id);
    broadcast('column_created', column);

    res.status(201).json(column);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.put('/columns/:id', (req, res) => {
  try {
    const db = getDb();
    const { name, position } = req.body;

    if (position !== undefined) {
      const column = db.prepare('SELECT * FROM columns WHERE id = ?').get(req.params.id);
      const oldPos = column.position;
      const newPos = position;

      if (oldPos < newPos) {
        db.prepare(`
          UPDATE columns SET position = position - 1
          WHERE board_id = ? AND position > ? AND position <= ?
        `).run(column.board_id, oldPos, newPos);
      } else if (oldPos > newPos) {
        db.prepare(`
          UPDATE columns SET position = position + 1
          WHERE board_id = ? AND position >= ? AND position < ?
        `).run(column.board_id, newPos, oldPos);
      }
    }

    db.prepare('UPDATE columns SET name = COALESCE(?, name), position = COALESCE(?, position) WHERE id = ?')
      .run(name, position, req.params.id);

    const updated = db.prepare('SELECT * FROM columns WHERE id = ?').get(req.params.id);
    broadcast('column_updated', updated);

    res.json(updated);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.delete('/columns/:id', (req, res) => {
  try {
    const db = getDb();
    const column = db.prepare('SELECT * FROM columns WHERE id = ?').get(req.params.id);

    db.prepare('DELETE FROM columns WHERE id = ?').run(req.params.id);

    db.prepare(`
      UPDATE columns SET position = position - 1
      WHERE board_id = ? AND position > ?
    `).run(column.board_id, column.position);

    broadcast('column_deleted', { id: req.params.id, board_id: column.board_id });

    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;