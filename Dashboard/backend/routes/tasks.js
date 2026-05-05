import express from 'express';
import { v4 as uuidv4 } from 'uuid';
import { getDb } from '../db.js';
import { broadcast } from '../websocket.js';
import { sendTaskNotification } from '../email.js';

const router = express.Router();

router.get('/tasks', (req, res) => {
  try {
    const db = getDb();
    const { board_id, column_id } = req.query;

    let query = 'SELECT * FROM tasks WHERE 1=1';
    const params = [];

    if (board_id) {
      query += ' AND board_id = ?';
      params.push(board_id);
    }
    if (column_id) {
      query += ' AND column_id = ?';
      params.push(column_id);
    }

    query += ' ORDER BY position';

    const tasks = db.prepare(query).all(...params);

    const tasksWithDetails = tasks.map(task => {
      const subtasks = db.prepare('SELECT * FROM subtasks WHERE task_id = ?').all(task.id);
      const comments = db.prepare('SELECT COUNT(*) as count FROM comments WHERE task_id = ?').get(task.id);
      const attachments = db.prepare('SELECT COUNT(*) as count FROM attachments WHERE task_id = ?').get(task.id);

      return {
        ...task,
        subtasks,
        comment_count: comments.count,
        attachment_count: attachments.count,
        labels: task.labels ? JSON.parse(task.labels) : []
      };
    });

    res.json(tasksWithDetails);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/tasks/:id', (req, res) => {
  try {
    const db = getDb();
    const task = db.prepare('SELECT * FROM tasks WHERE id = ?').get(req.params.id);

    if (!task) {
      return res.status(404).json({ error: 'Task not found' });
    }

    const subtasks = db.prepare('SELECT * FROM subtasks WHERE task_id = ? ORDER BY created_at').all(task.id);
    const comments = db.prepare('SELECT * FROM comments WHERE task_id = ? ORDER BY created_at DESC').all(task.id);
    const attachments = db.prepare('SELECT * FROM attachments WHERE task_id = ? ORDER BY created_at DESC').all(task.id);

    res.json({
      ...task,
      subtasks,
      comments,
      attachments,
      labels: task.labels ? JSON.parse(task.labels) : []
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/tasks', (req, res) => {
  try {
    const db = getDb();
    const { column_id, board_id, title, description, priority, due_date, start_date, assignee, labels } = req.body;

    const maxPos = db.prepare('SELECT MAX(position) as max FROM tasks WHERE column_id = ?').get(column_id);
    const position = (maxPos.max || 0) + 1;

    const id = uuidv4();
    db.prepare(`
      INSERT INTO tasks (id, column_id, board_id, title, description, position, priority, due_date, start_date, assignee, labels)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(id, column_id, board_id, title, description || '', position, priority || 'medium', due_date, start_date, assignee, labels ? JSON.stringify(labels) : null);

    const task = db.prepare('SELECT * FROM tasks WHERE id = ?').get(id);

    broadcast('task_created', task);

    if (assignee) {
      const user = db.prepare('SELECT * FROM users WHERE id = ?').get(assignee);
      if (user && user.email) {
        sendTaskNotification(user.email, task, 'assigned');
      }
    }

    res.status(201).json(task);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.put('/tasks/:id', (req, res) => {
  try {
    const db = getDb();
    const { title, description, priority, due_date, start_date, assignee, labels, column_id, position } = req.body;

    const oldTask = db.prepare('SELECT * FROM tasks WHERE id = ?').get(req.params.id);

    if (column_id !== undefined && position !== undefined) {
      const { column_id: oldColumnId, position: oldPosition } = oldTask;

      if (oldColumnId !== column_id || oldPosition !== position) {
        if (oldColumnId === column_id) {
          if (oldPosition < position) {
            db.prepare(`
              UPDATE tasks SET position = position - 1
              WHERE column_id = ? AND position > ? AND position <= ?
            `).run(column_id, oldPosition, position);
          } else {
            db.prepare(`
              UPDATE tasks SET position = position + 1
              WHERE column_id = ? AND position >= ? AND position < ?
            `).run(column_id, position, oldPosition);
          }
        } else {
          db.prepare(`
            UPDATE tasks SET position = position - 1
            WHERE column_id = ? AND position > ?
          `).run(oldColumnId, oldPosition);

          db.prepare(`
            UPDATE tasks SET position = position + 1
            WHERE column_id = ? AND position >= ?
          `).run(column_id, position);
        }

        db.prepare(`
          UPDATE tasks SET column_id = ?, position = ?, updated_at = CURRENT_TIMESTAMP
          WHERE id = ?
        `).run(column_id, position, req.params.id);
      }
    }

    const updateFields = [];
    const updateValues = [];

    if (title !== undefined) { updateFields.push('title = ?'); updateValues.push(title); }
    if (description !== undefined) { updateFields.push('description = ?'); updateValues.push(description); }
    if (priority !== undefined) { updateFields.push('priority = ?'); updateValues.push(priority); }
    if (due_date !== undefined) { updateFields.push('due_date = ?'); updateValues.push(due_date); }
    if (start_date !== undefined) { updateFields.push('start_date = ?'); updateValues.push(start_date); }
    if (assignee !== undefined) { updateFields.push('assignee = ?'); updateValues.push(assignee); }
    if (labels !== undefined) { updateFields.push('labels = ?'); updateValues.push(JSON.stringify(labels)); }

    if (updateFields.length > 0) {
      updateValues.push(req.params.id);
      db.prepare(`UPDATE tasks SET ${updateFields.join(', ')} WHERE id = ?`).run(...updateValues);
    }

    const task = db.prepare('SELECT * FROM tasks WHERE id = ?').get(req.params.id);

    broadcast('task_updated', task);

    if (assignee && assignee !== oldTask.assignee) {
      const user = db.prepare('SELECT * FROM users WHERE id = ?').get(assignee);
      if (user && user.email) {
        sendTaskNotification(user.email, task, 'assigned');
      }
    }

    res.json(task);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.delete('/tasks/:id', (req, res) => {
  try {
    const db = getDb();
    const task = db.prepare('SELECT * FROM tasks WHERE id = ?').get(req.params.id);

    db.prepare('DELETE FROM tasks WHERE id = ?').run(req.params.id);

    db.prepare(`
      UPDATE tasks SET position = position - 1
      WHERE column_id = ? AND position > ?
    `).run(task.column_id, task.position);

    broadcast('task_deleted', { id: req.params.id, column_id: task.column_id });

    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/tasks/:id/move', (req, res) => {
  try {
    const db = getDb();
    const { column_id, position } = req.body;

    const task = db.prepare('SELECT * FROM tasks WHERE id = ?').get(req.params.id);
    if (!task) {
      return res.status(404).json({ error: 'Task not found' });
    }

    const oldColumnId = task.column_id;
    const oldPosition = task.position;

    if (oldColumnId === column_id && oldPosition === position) {
      return res.json(task);
    }

    if (oldColumnId === column_id) {
      if (oldPosition < position) {
        db.prepare(`
          UPDATE tasks SET position = position - 1
          WHERE column_id = ? AND position > ? AND position <= ?
        `).run(column_id, oldPosition, position);
      } else {
        db.prepare(`
          UPDATE tasks SET position = position + 1
          WHERE column_id = ? AND position >= ? AND position < ?
        `).run(column_id, position, oldPosition);
      }
    } else {
      db.prepare(`
        UPDATE tasks SET position = position - 1
        WHERE column_id = ? AND position > ?
      `).run(oldColumnId, oldPosition);

      db.prepare(`
        UPDATE tasks SET position = position + 1
        WHERE column_id = ? AND position >= ?
      `).run(column_id, position);
    }

    db.prepare('UPDATE tasks SET column_id = ?, position = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?')
      .run(column_id, position, req.params.id);

    const updatedTask = db.prepare('SELECT * FROM tasks WHERE id = ?').get(req.params.id);

    broadcast('task_moved', {
      task: updatedTask,
      oldColumnId,
      oldPosition,
      newColumnId: column_id,
      newPosition: position
    });

    res.json(updatedTask);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/tasks/:id/subtasks', (req, res) => {
  try {
    const db = getDb();
    const subtasks = db.prepare('SELECT * FROM subtasks WHERE task_id = ? ORDER BY created_at').all(req.params.id);
    res.json(subtasks);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/tasks/:id/subtasks', (req, res) => {
  try {
    const db = getDb();
    const { title } = req.body;
    const id = uuidv4();

    db.prepare('INSERT INTO subtasks (id, task_id, title) VALUES (?, ?, ?)').run(id, req.params.id, title);

    const subtask = db.prepare('SELECT * FROM subtasks WHERE id = ?').get(id);
    broadcast('subtask_created', subtask);

    res.status(201).json(subtask);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.put('/subtasks/:id', (req, res) => {
  try {
    const db = getDb();
    const { title, completed } = req.body;

    db.prepare('UPDATE subtasks SET title = COALESCE(?, title), completed = COALESCE(?, completed) WHERE id = ?')
      .run(title, completed !== undefined ? (completed ? 1 : 0) : null, req.params.id);

    const subtask = db.prepare('SELECT * FROM subtasks WHERE id = ?').get(req.params.id);
    broadcast('subtask_updated', subtask);

    res.json(subtask);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.delete('/subtasks/:id', (req, res) => {
  try {
    const db = getDb();
    db.prepare('DELETE FROM subtasks WHERE id = ?').run(req.params.id);
    broadcast('subtask_deleted', { id: req.params.id });
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;