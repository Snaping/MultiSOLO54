const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { getDB } = require('../database');
const router = express.Router();

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-in-production';

router.post('/register', async (req, res) => {
  const { username, password, email } = req.body;

  if (!username || !password || !email) {
    return res.status(400).json({ error: '请提供用户名、密码和邮箱' });
  }

  const db = getDB();
  const hashedPassword = bcrypt.hashSync(password, 10);

  db.get('SELECT * FROM users WHERE username = ? OR email = ?', [username, email], (err, row) => {
    if (err) {
      db.close();
      return res.status(500).json({ error: '数据库查询失败' });
    }

    if (row) {
      db.close();
      return res.status(400).json({ error: '用户名或邮箱已存在' });
    }

    db.run(
      'INSERT INTO users (username, password, email, created_at) VALUES (?, ?, ?, ?)',
      [username, hashedPassword, email, new Date().toISOString()],
      function (err) {
        db.close();
        if (err) {
          return res.status(500).json({ error: '用户创建失败' });
        }

        const token = jwt.sign(
          { id: this.lastID, username },
          JWT_SECRET,
          { expiresIn: '7d' }
        );

        res.status(201).json({
          message: '注册成功',
          token,
          user: { id: this.lastID, username, email }
        });
      }
    );
  });
});

router.post('/login', async (req, res) => {
  const { username, password } = req.body;

  if (!username || !password) {
    return res.status(400).json({ error: '请提供用户名和密码' });
  }

  const db = getDB();

  db.get('SELECT * FROM users WHERE username = ?', [username], (err, user) => {
    db.close();
    if (err) {
      return res.status(500).json({ error: '数据库查询失败' });
    }

    if (!user || !bcrypt.compareSync(password, user.password)) {
      return res.status(401).json({ error: '用户名或密码错误' });
    }

    const token = jwt.sign(
      { id: user.id, username: user.username },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.json({
      message: '登录成功',
      token,
      user: { id: user.id, username: user.username, email: user.email }
    });
  });
});

module.exports = router;