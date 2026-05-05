const express = require('express');
const { getDB } = require('../database');
const authMiddleware = require('../middleware/auth');
const router = express.Router();

router.get('/', authMiddleware, (req, res) => {
  const db = getDB();
  db.all('SELECT * FROM payment_accounts WHERE user_id = ? ORDER BY is_default DESC, created_at DESC', [req.user.id], (err, accounts) => {
    db.close();
    if (err) {
      return res.status(500).json({ error: '账户查询失败' });
    }
    res.json({ accounts: accounts.map(a => ({ ...a, account_info: JSON.parse(a.account_info) })) });
  });
});

router.post('/', authMiddleware, (req, res) => {
  const { type, account_info, is_default } = req.body;
  
  if (!type || !account_info) {
    return res.status(400).json({ error: '请提供完整的账户信息' });
  }

  const validTypes = ['bank_card', 'wechat', 'alipay'];
  if (!validTypes.includes(type)) {
    return res.status(400).json({ error: '无效的支付方式' });
  }

  const db = getDB();

  db.serialize(() => {
    if (is_default) {
      db.run('UPDATE payment_accounts SET is_default = 0 WHERE user_id = ?', [req.user.id]);
    }

    db.run(
      'INSERT INTO payment_accounts (user_id, type, account_info, is_default, created_at) VALUES (?, ?, ?, ?, ?)',
      [req.user.id, type, JSON.stringify(account_info), is_default ? 1 : 0, new Date().toISOString()],
      function(err) {
        db.close();
        if (err) {
          return res.status(500).json({ error: '账户绑定失败' });
        }
        res.status(201).json({ message: '账户绑定成功', accountId: this.lastID });
      }
    );
  });
});

router.put('/:id/default', authMiddleware, (req, res) => {
  const { id } = req.params;
  const db = getDB();

  db.serialize(() => {
    db.run('UPDATE payment_accounts SET is_default = 0 WHERE user_id = ?', [req.user.id]);
    db.run('UPDATE payment_accounts SET is_default = 1 WHERE id = ? AND user_id = ?', [id, req.user.id], function(err) {
      db.close();
      if (err) {
        return res.status(500).json({ error: '设置默认账户失败' });
      }
      if (this.changes === 0) {
        return res.status(404).json({ error: '账户不存在' });
      }
      res.json({ message: '设置默认账户成功' });
    });
  });
});

router.delete('/:id', authMiddleware, (req, res) => {
  const { id } = req.params;
  const db = getDB();
  db.run('DELETE FROM payment_accounts WHERE id = ? AND user_id = ?', [id, req.user.id], function(err) {
    db.close();
    if (err) {
      return res.status(500).json({ error: '账户解绑失败' });
    }
    if (this.changes === 0) {
      return res.status(404).json({ error: '账户不存在' });
    }
    res.json({ message: '账户解绑成功' });
  });
});

module.exports = router;
