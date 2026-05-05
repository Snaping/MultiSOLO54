const express = require('express');
const { getDB } = require('../database');
const authMiddleware = require('../middleware/auth');
const router = express.Router();

router.post('/', authMiddleware, (req, res) => {
  const { order_id, payment_method, account_id } = req.body;

  if (!order_id || !payment_method) {
    return res.status(400).json({ error: '请提供订单ID和支付方式' });
  }

  const db = getDB();

  db.get('SELECT * FROM orders WHERE id = ?', [order_id], (err, order) => {
    if (err) {
      db.close();
      return res.status(500).json({ error: '订单查询失败' });
    }
    if (!order) {
      db.close();
      return res.status(404).json({ error: '订单不存在' });
    }
    if (order.status === 'paid') {
      db.close();
      return res.status(400).json({ error: '订单已支付' });
    }

    db.run(
      'INSERT INTO payments (order_id, user_id, account_id, payment_method, amount, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [order_id, req.user.id, account_id || null, payment_method, order.total_amount, 'pending', new Date().toISOString()],
      function(err) {
        if (err) {
          db.close();
          return res.status(500).json({ error: '支付记录创建失败' });
        }
        const paymentId = this.lastID;
        const transactionId = `TXN${Date.now()}`;

        setTimeout(() => {
          const updateDb = getDB();
          updateDb.serialize(() => {
            updateDb.run(
              'UPDATE payments SET status = ?, transaction_id = ?, paid_at = ? WHERE id = ?',
              ['success', transactionId, new Date().toISOString(), paymentId]
            );
            updateDb.run(
              'UPDATE orders SET status = ? WHERE id = ?',
              ['paid', order_id]
            );
            updateDb.close();
          });
        }, 1500);

        db.close();
        res.status(201).json({ 
          message: '支付请求已提交', 
          paymentId,
          transactionId,
          estimatedTime: '1-2秒'
        });
      }
    );
  });
});

router.get('/:id', authMiddleware, (req, res) => {
  const { id } = req.params;
  const db = getDB();
  db.get('SELECT * FROM payments WHERE id = ? AND user_id = ?', [id, req.user.id], (err, payment) => {
    db.close();
    if (err) {
      return res.status(500).json({ error: '支付记录查询失败' });
    }
    if (!payment) {
      return res.status(404).json({ error: '支付记录不存在' });
    }
    res.json({ payment });
  });
});

router.get('/order/:orderId', authMiddleware, (req, res) => {
  const { orderId } = req.params;
  const db = getDB();
  db.all('SELECT * FROM payments WHERE order_id = ? AND user_id = ? ORDER BY created_at DESC', [orderId, req.user.id], (err, payments) => {
    db.close();
    if (err) {
      return res.status(500).json({ error: '支付记录查询失败' });
    }
    res.json({ payments });
  });
});

router.post('/:id/simulate', authMiddleware, (req, res) => {
  const { id } = req.params;
  const { success = true } = req.body;
  const db = getDB();

  db.get('SELECT * FROM payments WHERE id = ? AND user_id = ?', [id, req.user.id], (err, payment) => {
    if (err) {
      db.close();
      return res.status(500).json({ error: '支付记录查询失败' });
    }
    if (!payment) {
      db.close();
      return res.status(404).json({ error: '支付记录不存在' });
    }
    if (payment.status !== 'pending') {
      db.close();
      return res.status(400).json({ error: '该支付已处理' });
    }

    const newStatus = success ? 'success' : 'failed';
    const transactionId = success ? `TXN${Date.now()}` : null;

    db.serialize(() => {
      db.run(
        'UPDATE payments SET status = ?, transaction_id = ?, paid_at = ? WHERE id = ?',
        [newStatus, transactionId, success ? new Date().toISOString() : null, id]
      );
      
      if (success) {
        db.run(
          'UPDATE orders SET status = ? WHERE id = ?',
          ['paid', payment.order_id]
        );
      }

      db.close((err) => {
        if (err) {
          return res.status(500).json({ error: '支付状态更新失败' });
        }
        res.json({ 
          message: success ? '模拟支付成功' : '模拟支付失败', 
          status: newStatus,
          transactionId
        });
      });
    });
  });
});

module.exports = router;
