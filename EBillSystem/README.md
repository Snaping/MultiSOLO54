# 电商订单管理系统

一个完整的电商订单管理系统，包含用户认证、商品管理等功能。

## 技术栈

- **前端**: Vue 3 + Element Plus + Vite + Pinia + Vue Router + Axios
- **后端**: Express.js + SQLite3 + JWT + bcryptjs

## 项目结构

```
EBillSystem/
├── backend/          # 后端代码
│   ├── routes/       # API 路由
│   ├── middleware/   # 中间件
│   ├── database.js   # 数据库初始化
│   └── server.js     # 服务器入口
├── frontend/         # 前端代码
│   ├── src/
│   │   ├── views/    # 页面组件
│   │   ├── stores/   # Pinia 状态管理
│   │   ├── router/   # 路由配置
│   │   └── utils/    # 工具函数
│   └── index.html
└── README.md
```

## 快速开始

### 1. 安装依赖

```bash
# 方式一：分别安装
cd backend && npm install
cd ../frontend && npm install

# 方式二：使用根目录脚本
npm run install:all
```

### 2. 启动后端服务

```bash
cd backend
npm run dev
# 后端将运行在 http://localhost:3000
```

### 3. 启动前端服务

新开一个终端窗口：

```bash
cd frontend
npm run dev
# 前端将运行在 http://localhost:5173
```

## 功能说明

### 用户模块
- 用户注册：提供用户名、邮箱、密码进行注册
- 用户登录：使用用户名和密码登录
- JWT 认证：登录后使用 JWT token 进行身份验证

### 商品模块
- 商品列表：查看所有商品
- 新增商品：创建新商品
- 编辑商品：修改商品信息
- 删除商品：删除指定商品

## API 接口

### 认证接口
- `POST /api/auth/register` - 用户注册
- `POST /api/auth/login` - 用户登录

### 商品接口
- `GET /api/products` - 获取商品列表
- `GET /api/products/:id` - 获取单个商品
- `POST /api/products` - 创建商品（需要认证）
- `PUT /api/products/:id` - 更新商品（需要认证）
- `DELETE /api/products/:id` - 删除商品（需要认证）

## 数据库

使用 SQLite 数据库，包含以下表：
- `users` - 用户表
- `products` - 商品表
- `orders` - 订单表
- `order_items` - 订单项表

数据库文件会在首次运行时自动创建在 `backend/ebill.db`。
