import nodemailer from 'nodemailer';
import { getDb } from './db.js';

let transporter = null;

try {
  transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.ethereal.email',
    port: process.env.SMTP_PORT || 587,
    secure: false,
    auth: {
      user: process.env.SMTP_USER || 'test@ethereal.email',
      pass: process.env.SMTP_PASS || 'testpassword'
    }
  });
} catch (err) {
  console.log('Email service: using mock mode (no SMTP configured)');
}

export async function sendEmail(to, subject, html) {
  if (!transporter) {
    console.log(`[Mock Email] To: ${to}, Subject: ${subject}`);
    return { success: false, mock: true };
  }

  try {
    const info = await transporter.sendMail({
      from: '"Kanban App" <notifications@kanban.app>',
      to,
      subject,
      html
    });
    console.log('Email sent:', info.messageId);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error('Email send error:', error);
    return { success: false, error: error.message };
  }
}

export async function sendTaskNotification(email, task, type) {
  const subjects = {
    assigned: `You have been assigned to: ${task.title}`,
    mentioned: `You were mentioned in: ${task.title}`,
    due_soon: `Task due soon: ${task.title}`,
    completed: `Task completed: ${task.title}`
  };

  const html = {
    assigned: `
      <h2>Task Assignment</h2>
      <p>You have been assigned to a new task:</p>
      <h3>${task.title}</h3>
      <p><strong>Priority:</strong> ${task.priority}</p>
      <p><strong>Due Date:</strong> ${task.due_date || 'Not set'}</p>
      ${task.description ? `<p><strong>Description:</strong> ${task.description}</p>` : ''}
    `,
    mentioned: `
      <h2>You were mentioned</h2>
      <p>A comment mentions you in task:</p>
      <h3>${task.title}</h3>
    `,
    due_soon: `
      <h2>Task Due Soon</h2>
      <p>The following task is due soon:</p>
      <h3>${task.title}</h3>
      <p><strong>Due Date:</strong> ${task.due_date}</p>
    `,
    completed: `
      <h2>Task Completed</h2>
      <p>A task has been marked as complete:</p>
      <h3>${task.title}</h3>
    `
  };

  return sendEmail(email, subjects[type] || type, html[type] || html.assigned);
}

export function setupEmailScheduler() {
  setInterval(async () => {
    try {
      const db = getDb();
      const now = new Date();
      const tomorrow = new Date(now.getTime() + 24 * 60 * 60 * 1000);

      const dueSoonTasks = db.prepare(`
        SELECT t.*, u.email, u.name as assignee_name
        FROM tasks t
        LEFT JOIN users u ON t.assignee = u.id
        WHERE t.due_date IS NOT NULL
        AND t.due_date <= ?
        AND t.due_date >= ?
        AND NOT EXISTS (
          SELECT 1 FROM notifications n
          WHERE n.task_id = t.id AND n.type = 'due_soon' AND n.email_sent = 1
        )
      `).all(tomorrow.toISOString().split('T')[0], now.toISOString().split('T')[0]);

      for (const task of dueSoonTasks) {
        if (task.email) {
          await sendTaskNotification(task.email, task, 'due_soon');

          db.prepare(`
            INSERT INTO notifications (id, user_id, type, title, message, task_id, email_sent)
            VALUES (?, ?, ?, ?, ?, ?, 1)
          `).run(
            crypto.randomUUID(),
            task.assignee,
            'due_soon',
            'Task due soon',
            `Task "${task.title}" is due soon`,
            task.id
          );
        }
      }
    } catch (error) {
      console.error('Email scheduler error:', error);
    }
  }, 60 * 60 * 1000);

  console.log('Email scheduler initialized');
}