import express from 'express';
import multer from 'multer';
import path from 'path';
import { fileURLToPath } from 'url';
import { dirname } from 'path';
import { v4 as uuidv4 } from 'uuid';
import { getDb } from '../db.js';
import { broadcast } from '../websocket.js';
import { existsSync, mkdirSync } from 'fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const uploadDir = path.join(__dirname, '..', 'uploads');
if (!existsSync(uploadDir)) {
  mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueName = `${uuidv4()}${path.extname(file.originalname)}`;
    cb(null, uniqueName);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 }
});

const router = express.Router();

router.get('/tasks/:taskId/attachments', (req, res) => {
  try {
    const db = getDb();
    const attachments = db.prepare(
      'SELECT * FROM attachments WHERE task_id = ? ORDER BY created_at DESC'
    ).all(req.params.taskId);
    res.json(attachments);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/tasks/:taskId/attachments', upload.single('file'), (req, res) => {
  try {
    const db = getDb();
    const { original_name, mime_type, size } = req.body;
    const id = uuidv4();
    const filename = req.file ? req.file.filename : null;

    db.prepare(`
      INSERT INTO attachments (id, task_id, filename, original_name, mime_type, size)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(id, req.params.taskId, filename, original_name, mime_type, size);

    const attachment = db.prepare('SELECT * FROM attachments WHERE id = ?').get(id);
    broadcast('attachment_created', { attachment, task_id: req.params.taskId });

    res.status(201).json(attachment);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.delete('/attachments/:id', (req, res) => {
  try {
    const db = getDb();
    const attachment = db.prepare('SELECT * FROM attachments WHERE id = ?').get(req.params.id);

    if (attachment && attachment.filename) {
      const filePath = path.join(uploadDir, attachment.filename);
      if (existsSync(filePath)) {
        import('fs').then(({ unlinkSync }) => unlinkSync(filePath));
      }
    }

    db.prepare('DELETE FROM attachments WHERE id = ?').run(req.params.id);
    broadcast('attachment_deleted', { id: req.params.id });

    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;