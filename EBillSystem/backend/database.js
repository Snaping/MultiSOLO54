const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.join(__dirname, 'database.sqlite');

async function initDB() {
  return new Promise((resolve, reject) => {
    const db = new sqlite3.Database(dbPath);
    
    db.serialize(() => {
      db.run('CREATE TABLE IF NOT EXISTS users (id INTEGER PRIMARY KEY AUTOINCREMENT, username TEXT UNIQUE NOT NULL, password TEXT NOT NULL, email TEXT UNIQUE NOT NULL, created_at TEXT NOT NULL)');
      db.run('CREATE TABLE IF NOT EXISTS products (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, description TEXT DEFAULT "", price REAL NOT NULL, stock INTEGER DEFAULT 0, category TEXT DEFAULT "", created_at TEXT NOT NULL, updated_at TEXT NOT NULL)');
      db.run('CREATE TABLE IF NOT EXISTS orders (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL, total_amount REAL NOT NULL, status TEXT DEFAULT "pending", created_at TEXT NOT NULL, FOREIGN KEY (user_id) REFERENCES users(id))');
      db.run('CREATE TABLE IF NOT EXISTS order_items (id INTEGER PRIMARY KEY AUTOINCREMENT, order_id INTEGER NOT NULL, product_id INTEGER NOT NULL, quantity INTEGER NOT NULL, price REAL NOT NULL, FOREIGN KEY (order_id) REFERENCES orders(id), FOREIGN KEY (product_id) REFERENCES products(id))');
      db.run('CREATE TABLE IF NOT EXISTS payment_accounts (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL, type TEXT NOT NULL, account_info TEXT NOT NULL, is_default INTEGER DEFAULT 0, created_at TEXT NOT NULL, FOREIGN KEY (user_id) REFERENCES users(id))');
      db.run('CREATE TABLE IF NOT EXISTS payments (id INTEGER PRIMARY KEY AUTOINCREMENT, order_id INTEGER NOT NULL, user_id INTEGER NOT NULL, account_id INTEGER, payment_method TEXT NOT NULL, amount REAL NOT NULL, status TEXT NOT NULL, transaction_id TEXT, created_at TEXT NOT NULL, paid_at TEXT, FOREIGN KEY (order_id) REFERENCES orders(id), FOREIGN KEY (user_id) REFERENCES users(id), FOREIGN KEY (account_id) REFERENCES payment_accounts(id))');
    });

    db.close((err) => {
      if (err) {
        console.error('数据库关闭失败:', err);
        reject(err);
      } else {
        console.log('数据库初始化完成');
        resolve();
      }
    });
  });
}

function getDB() {
  return new sqlite3.Database(dbPath);
}

module.exports = { initDB, getDB };
