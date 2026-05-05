import express from 'express';
import { v4 as uuidv4 } from 'uuid';
import { getDb } from '../db.js';
import { broadcast } from '../websocket.js';

const router = express.Router();

router.get('/notifications', (req, res) => {
  try {
    const db = getDb();
    const { user_id, unread_only } = req.query;

    let query = 'SELECT * FROM notifications WHERE 1=1';
    const params = [];

    if (user_id) {
      query += ' AND user_id = ?';
      params.push(user_id);
    }

    if (unread_only === 'true') {
      query += ' AND read = 0';
    }

    query += ' ORDER BY created_at DESC LIMIT 50';

    const notifications = db.prepare(query).all(...params);
    res.json(notifications);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.put('/notifications/:id/read', (req, res) => {
  try {
    const db = getDb();
    db.prepare('UPDATE notifications SET read = 1 WHERE id = ?').run(req.params.id);

    const notification = db.prepare('SELECT * FROM notifications WHERE id = ?').get(req.params.id);
    broadcast('notification_read', notification);

    res.json(notification);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.put('/notifications/read-all', (req, res) => {
  try {
    const db = getDb();
    const { user_id } = req.body;

    if (user_id) {
      db.prepare('UPDATE notifications SET read = 1 WHERE user_id = ? AND read = 0').run(user_id);
    } else {
      db.prepare('UPDATE notifications SET read = 1 WHERE read = 0').run();
    }

    broadcast('notifications_read_all', { user_id });
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.delete('/notifications/:id', (req, res) => {
  try {
    const db = getDb();
    db.prepare('DELETE FROM notifications WHERE id = ?').run(req.params.id);
    broadcast('notification_deleted', { id: req.params.id });
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/notifications/unread-count', (req, res) => {
  try {
    const db = getDb();
    const { user_id } = req.query;

    let query = 'SELECT COUNT(*) as count FROM notifications WHERE read = 0';
    const params = [];

    if (user_id) {
      query += ' AND user_id = ?';
      params.push(user_id);
    }

    const result = db.prepare(query).get(...params);
    res.json({ count: result.count });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;