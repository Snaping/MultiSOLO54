const express = require('express');
const ExcelJS = require('exceljs');
const { getDB } = require('../database');
const authMiddleware = require('../middleware/auth');
const router = express.Router();

router.get('/', authMiddleware, (req, res) => {
  const { startDate, endDate } = req.query;
  let sql = `
    SELECT 
      o.id, 
      o.user_id, 
      u.username, 
      u.email,
      o.total_amount, 
      o.status, 
      o.created_at
    FROM orders o
    LEFT JOIN users u ON o.user_id = u.id
  `;
  const params = [];

  if (startDate && endDate) {
    sql += ' WHERE DATE(o.created_at) BETWEEN ? AND ?';
    params.push(startDate, endDate);
  } else if (startDate) {
    sql += ' WHERE DATE(o.created_at) >= ?';
    params.push(startDate);
  } else if (endDate) {
    sql += ' WHERE DATE(o.created_at) <= ?';
    params.push(endDate);
  }

  sql += ' ORDER BY o.created_at DESC';

  const db = getDB();
  db.all(sql, params, (err, orders) => {
    if (err) {
      db.close();
      return res.status(500).json({ error: '订单查询失败' });
    }

    const orderIds = orders.map(o => o.id);
    if (orderIds.length === 0) {
      db.close();
      return res.json({ orders: [], orderItems: [] });
    }

    const placeholders = orderIds.map(() => '?').join(',');
    db.all(`SELECT * FROM order_items WHERE order_id IN (${placeholders})`, orderIds, (err, orderItems) => {
      db.close();
      if (err) {
        return res.status(500).json({ error: '订单详情查询失败' });
      }
      res.json({ orders, orderItems });
    });
  });
});

router.get('/:id', authMiddleware, (req, res) => {
  const { id } = req.params;
  const db = getDB();

  db.get(`
    SELECT 
      o.id, 
      o.user_id, 
      u.username, 
      u.email,
      o.total_amount, 
      o.status, 
      o.created_at
    FROM orders o
    LEFT JOIN users u ON o.user_id = u.id
    WHERE o.id = ?
  `, [id], (err, order) => {
    if (err) {
      db.close();
      return res.status(500).json({ error: '订单查询失败' });
    }
    if (!order) {
      db.close();
      return res.status(404).json({ error: '订单不存在' });
    }

    db.all(`SELECT * FROM order_items WHERE order_id = ?`, [id], (err, orderItems) => {
      db.close();
      if (err) {
        return res.status(500).json({ error: '订单详情查询失败' });
      }
      res.json({ order, orderItems });
    });
  });
});

router.post('/', authMiddleware, (req, res) => {
  const { items, userId } = req.body;

  if (!items || items.length === 0) {
    return res.status(400).json({ error: '订单不能为空' });
  }

  const db = getDB();
  const productIds = items.map(item => item.productId);
  const placeholders = productIds.map(() => '?').join(',');

  db.all(`SELECT * FROM products WHERE id IN (${placeholders})`, productIds, (err, products) => {
    if (err) {
      db.close();
      return res.status(500).json({ error: '商品查询失败' });
    }

    let totalAmount = 0;
    const validItems = [];

    for (const item of items) {
      const product = products.find(p => p.id === item.productId);
      if (!product) {
        continue;
      }
      if (product.stock < item.quantity) {
        db.close();
        return res.status(400).json({ error: `商品 ${product.name} 库存不足` });
      }
      validItems.push({
        productId: item.productId,
        quantity: item.quantity,
        price: product.price,
        product
      });
      totalAmount += product.price * item.quantity;
    }

    if (validItems.length === 0) {
      db.close();
      return res.status(400).json({ error: '没有有效的商品' });
    }

    db.serialize(() => {
      db.run('BEGIN TRANSACTION');

      db.run(
        'INSERT INTO orders (user_id, total_amount, status, created_at) VALUES (?, ?, ?, ?)',
        [userId || req.user.id, totalAmount, 'pending', new Date().toISOString()],
        function (err) {
          if (err) {
            db.run('ROLLBACK');
            db.close();
            return res.status(500).json({ error: '订单创建失败' });
          }

          const orderId = this.lastID;
          let completed = 0;
          const total = validItems.length;

          for (const item of validItems) {
            db.run(
              'INSERT INTO order_items (order_id, product_id, quantity, price) VALUES (?, ?, ?, ?)',
              [orderId, item.productId, item.quantity, item.price]
            );
            db.run(
              'UPDATE products SET stock = stock - ?, updated_at = ? WHERE id = ?',
              [item.quantity, new Date().toISOString(), item.productId]
            );
            completed++;
          }

          db.run('COMMIT', (err) => {
            db.close();
            if (err) {
              return res.status(500).json({ error: '订单保存失败' });
            }
            res.status(201).json({ message: '订单创建成功', orderId });
          });
        }
      );
    });
  });
});

router.put('/:id/status', authMiddleware, (req, res) => {
  const { id } = req.params;
  const { status } = req.body;

  if (!['pending', 'paid', 'shipped', 'delivered', 'cancelled'].includes(status)) {
    return res.status(400).json({ error: '无效的订单状态' });
  }

  const db = getDB();
  db.run('UPDATE orders SET status = ? WHERE id = ?', [status, id], function (err) {
    db.close();
    if (err) {
      return res.status(500).json({ error: '订单状态更新失败' });
    }
    if (this.changes === 0) {
      return res.status(404).json({ error: '订单不存在' });
    }
    res.json({ message: '订单状态更新成功' });
  });
});

router.get('/export/excel', authMiddleware, async (req, res) => {
  const { startDate, endDate } = req.query;
  let sql = `
    SELECT 
      o.id as order_id, 
      o.user_id, 
      u.username, 
      u.email,
      o.total_amount, 
      o.status, 
      o.created_at
    FROM orders o
    LEFT JOIN users u ON o.user_id = u.id
  `;
  const params = [];

  if (startDate && endDate) {
    sql += ' WHERE DATE(o.created_at) BETWEEN ? AND ?';
    params.push(startDate, endDate);
  } else if (startDate) {
    sql += ' WHERE DATE(o.created_at) >= ?';
    params.push(startDate);
  } else if (endDate) {
    sql += ' WHERE DATE(o.created_at) <= ?';
    params.push(endDate);
  }

  sql += ' ORDER BY o.created_at DESC';

  const db = getDB();

  db.all(sql, params, (err, orders) => {
    if (err) {
      db.close();
      return res.status(500).json({ error: '订单查询失败' });
    }

    const orderIds = orders.map(o => o.order_id);
    if (orderIds.length === 0) {
      db.close();
      return res.status(404).json({ error: '没有可导出的订单' });
    }

    const placeholders = orderIds.map(() => '?').join(',');
    db.all(`
      SELECT 
        oi.*,
        p.name as product_name,
        p.category as product_category
      FROM order_items oi
      LEFT JOIN products p ON oi.product_id = p.id
      WHERE oi.order_id IN (${placeholders})
    `, orderIds, (err, orderItems) => {
      db.close();
      if (err) {
        return res.status(500).json({ error: '订单详情查询失败' });
      }

      const workbook = new ExcelJS.Workbook();
      const worksheet = workbook.addWorksheet('订单详情');

      worksheet.columns = [
        { header: '订单ID', key: 'order_id', width: 10 },
        { header: '用户名', key: 'username', width: 15 },
        { header: '邮箱', key: 'email', width: 25 },
        { header: '商品名称', key: 'product_name', width: 20 },
        { header: '商品分类', key: 'product_category', width: 15 },
        { header: '单价', key: 'price', width: 12 },
        { header: '数量', key: 'quantity', width: 10 },
        { header: '小计', key: 'subtotal', width: 12 },
        { header: '订单总额', key: 'total_amount', width: 12 },
        { header: '订单状态', key: 'status', width: 12 },
        { header: '创建时间', key: 'created_at', width: 20 }
      ];

      for (const order of orders) {
        const items = orderItems.filter(item => item.order_id === order.order_id);

        for (const item of items) {
          worksheet.addRow({
            order_id: order.order_id,
            username: order.username,
            email: order.email,
            product_name: item.product_name,
            product_category: item.product_category,
            price: item.price,
            quantity: item.quantity,
            subtotal: item.price * item.quantity,
            total_amount: order.total_amount,
            status: order.status,
            created_at: order.created_at
          });
        }

        if (items.length > 1) {
          worksheet.addRow({});
        }
      }

      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      res.setHeader('Content-Disposition', `attachment; filename=orders_${Date.now()}.xlsx`);

      workbook.xlsx.write(res).then(() => {
        res.end();
      }).catch(err => {
        console.error('Excel 导出失败:', err);
        res.status(500).json({ error: 'Excel 导出失败' });
      });
    });
  });
});

module.exports = router;
