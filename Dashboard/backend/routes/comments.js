import express from 'express';
import { v4 as uuidv4 } from 'uuid';
import { getDb } from '../db.js';
import { broadcast } from '../websocket.js';

const router = express.Router();

router.get('/tasks/:taskId/comments', (req, res) => {
  try {
    const db = getDb();
    const comments = db.prepare(
      'SELECT * FROM comments WHERE task_id = ? ORDER BY created_at DESC'
    ).all(req.params.taskId);
    res.json(comments);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/tasks/:taskId/comments', (req, res) => {
  try {
    const db = getDb();
    const { author, content } = req.body;
    const id = uuidv4();

    db.prepare('INSERT INTO comments (id, task_id, author, content) VALUES (?, ?, ?, ?)')
      .run(id, req.params.taskId, author, content);

    const comment = db.prepare('SELECT * FROM comments WHERE id = ?').get(id);
    const task = db.prepare('SELECT * FROM tasks WHERE id = ?').get(req.params.taskId);

    broadcast('comment_created', { comment, task_id: req.params.taskId });

    if (task && task.assignee) {
      const notificationId = uuidv4();
      db.prepare(`
        INSERT INTO notifications (id, user_id, type, title, message, task_id)
        VALUES (?, ?, ?, ?, ?, ?)
      `).run(
        notificationId,
        task.assignee,
        'comment',
        'New comment',
        `New comment on "${task.title}" by ${author}`,
        task.id
      );
    }

    res.status(201).json(comment);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.put('/comments/:id', (req, res) => {
  try {
    const db = getDb();
    const { content } = req.body;

    db.prepare('UPDATE comments SET content = ? WHERE id = ?').run(content, req.params.id);

    const comment = db.prepare('SELECT * FROM comments WHERE id = ?').get(req.params.id);
    broadcast('comment_updated', comment);

    res.json(comment);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.delete('/comments/:id', (req, res) => {
  try {
    const db = getDb();
    db.prepare('DELETE FROM comments WHERE id = ?').run(req.params.id);
    broadcast('comment_deleted', { id: req.params.id });
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;