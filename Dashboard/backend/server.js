import express from 'express';
import cors from 'cors';
import { WebSocketServer } from 'ws';
import { createServer } from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { initDatabase, getDb } from './db.js';
import { setupWebSocket } from './websocket.js';
import tasksRouter from './routes/tasks.js';
import boardsRouter from './routes/boards.js';
import commentsRouter from './routes/comments.js';
import attachmentsRouter from './routes/attachments.js';
import notificationsRouter from './routes/notifications.js';
import { setupEmailScheduler } from './email.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

initDatabase();

const server = createServer(app);
const wss = new WebSocketServer({ server });

setupWebSocket(wss);

app.use('/api/tasks', tasksRouter);
app.use('/api/boards', boardsRouter);
app.use('/api/comments', commentsRouter);
app.use('/api/attachments', attachmentsRouter);
app.use('/api/notifications', notificationsRouter);

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

setupEmailScheduler();

server.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
  console.log(`WebSocket server ready`);
});