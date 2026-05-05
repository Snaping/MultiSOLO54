const express = require('express');
const { getDB } = require('../database');
const authMiddleware = require('../middleware/auth');
const router = express.Router();

router.get('/', async (req, res) => {
  const db = getDB();
  db.all('SELECT * FROM products ORDER BY created_at DESC', (err, products) => {
    db.close();
    if (err) {
      return res.status(500).json({ error: '数据库查询失败' });
    }
    res.json({ products });
  });
});

router.get('/:id', async (req, res) => {
  const { id } = req.params;
  const db = getDB();
  db.get('SELECT * FROM products WHERE id = ?', [id], (err, product) => {
    db.close();
    if (err) {
      return res.status(500).json({ error: '数据库查询失败' });
    }
    if (!product) {
      return res.status(404).json({ error: '商品不存在' });
    }
    res.json({ product });
  });
});

router.post('/', authMiddleware, async (req, res) => {
  const { name, description, price, stock, category } = req.body;

  if (!name || price === undefined) {
    return res.status(400).json({ error: '请提供商品名称和价格' });
  }

  const db = getDB();
  db.run(
    'INSERT INTO products (name, description, price, stock, category, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
    [name, description || '', Number(price), Number(stock) || 0, category || '', new Date().toISOString(), new Date().toISOString()],
    function (err) {
      db.close();
      if (err) {
        return res.status(500).json({ error: '商品创建失败' });
      }

      db.get('SELECT * FROM products WHERE id = ?', [this.lastID], (err, product) => {
        if (err) {
          return res.status(500).json({ error: '获取商品信息失败' });
        }
        res.status(201).json({
          message: '商品创建成功',
          product
        });
      });
    }
  );
});

router.put('/:id', authMiddleware, async (req, res) => {
  const { id } = req.params;
  const { name, description, price, stock, category } = req.body;

  const db = getDB();
  db.run(
    'UPDATE products SET name = ?, description = ?, price = ?, stock = ?, category = ?, updated_at = ? WHERE id = ?',
    [name, description, Number(price), Number(stock), category, new Date().toISOString(), id],
    function (err) {
      db.close();
      if (err) {
        return res.status(500).json({ error: '商品更新失败' });
      }
      if (this.changes === 0) {
        return res.status(404).json({ error: '商品不存在' });
      }
      res.json({ message: '商品更新成功' });
    }
  );
});

router.delete('/:id', authMiddleware, async (req, res) => {
  const { id } = req.params;

  const db = getDB();
  db.run('DELETE FROM products WHERE id = ?', [id], function (err) {
    db.close();
    if (err) {
      return res.status(500).json({ error: '商品删除失败' });
    }
    if (this.changes === 0) {
      return res.status(404).json({ error: '商品不存在' });
    }
    res.json({ message: '商品删除成功' });
  });
});

module.exports = router;