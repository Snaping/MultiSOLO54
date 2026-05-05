# 博客内容管理系统

一个完整的博客系统，包含前端 React + Ant Design，后端 Flask RESTful API，数据库 PostgreSQL。

## 功能特性

### 文章模块
- 富文本编辑（支持 HTML）
- Markdown 支持
- 文章分类和标签
- 精选文章标记
- 文章点赞和浏览统计

### 评论模块
- 多级评论（回复功能）
- @用户提及功能
- 评论点赞
- 软删除评论

### 用户模块
- 用户注册和登录
- JWT 认证
- 角色权限系统（作者/管理员）
- 用户资料管理

## 技术栈

### 后端
- Flask 3.0
- Flask-SQLAlchemy
- Flask-JWT-Extended
- PostgreSQL
- bcrypt 密码加密
- markdown-html 渲染

### 前端
- React 18
- Vite
- Ant Design 5
- React Router 6
- React Query
- TailwindCSS
- react-markdown

## 项目结构

```
BlogSystem/
├── backend/
│   ├── app.py              # Flask 应用入口
│   ├── config.py           # 配置文件
│   ├── models.py           # 数据库模型
│   ├── requirements.txt    # Python 依赖
│   └── routes/             # API 路由
│       ├── auth.py         # 认证接口
│       ├── articles.py     # 文章接口
│       ├── comments.py     # 评论接口
│       ├── categories.py   # 分类接口
│       ├── tags.py         # 标签接口
│       └── users.py        # 用户接口
│
└── frontend/
    ├── package.json
    ├── vite.config.js
    ├── tailwind.config.js
    ├── index.html
    └── src/
        ├── main.jsx
        ├── App.jsx
        ├── api/
        │   └── index.js    # API 请求封装
        ├── components/
        │   ├── Layout.jsx
        │   ├── Editor.jsx
        │   └── CommentSection.jsx
        ├── pages/
        │   ├── Home.jsx
        │   ├── ArticleDetail.jsx
        │   ├── ArticleEditor.jsx
        │   ├── ArticleList.jsx
        │   ├── Login.jsx
        │   ├── Register.jsx
        │   ├── Profile.jsx
        │   ├── UserManagement.jsx
        │   └── NotFound.jsx
        └── store/
            └── authStore.js
```

## 安装和运行

### 后端设置

1. 确保已安装 PostgreSQL 并创建数据库：
```sql
CREATE DATABASE blogsystem;
```

2. 创建虚拟环境并安装依赖：
```bash
cd backend
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate
pip install -r requirements.txt
```

3. 配置数据库连接（编辑 config.py 或设置环境变量）：
```bash
export DATABASE_URL=postgresql://postgres:postgres@localhost:5432/blogsystem
```

4. 初始化数据库并运行：
```bash
cd backend
flask db init
flask db migrate
flask db upgrade
python app.py
```

后端将在 http://localhost:5000 运行

### 前端设置

1. 安装依赖：
```bash
cd frontend
npm install
```

2. 启动开发服务器：
```bash
npm run dev
```

前端将在 http://localhost:3000 运行

### 默认账号

注册第一个用户时默认为作者角色。如需管理员账号，请手动修改数据库中用户的 role 字段为 'admin'。

## API 文档

### 认证接口
- `POST /api/auth/register` - 用户注册
- `POST /api/auth/login` - 用户登录
- `GET /api/auth/me` - 获取当前用户
- `PUT /api/auth/me` - 更新当前用户
- `POST /api/auth/change-password` - 修改密码

### 文章接口
- `GET /api/articles` - 获取文章列表
- `GET /api/articles/:id` - 获取文章详情
- `POST /api/articles` - 创建文章
- `PUT /api/articles/:id` - 更新文章
- `DELETE /api/articles/:id` - 删除文章
- `POST /api/articles/:id/like` - 点赞文章

### 评论接口
- `GET /api/comments?article_id=xxx` - 获取评论列表
- `POST /api/comments` - 创建评论
- `PUT /api/comments/:id` - 更新评论
- `DELETE /api/comments/:id` - 删除评论
- `POST /api/comments/:id/like` - 点赞评论

### 用户接口（管理员）
- `GET /api/users` - 获取用户列表
- `PUT /api/users/:id` - 更新用户
- `DELETE /api/users/:id` - 停用用户

### 分类和标签接口
- `GET /api/categories` - 获取分类列表
- `POST /api/categories` - 创建分类（管理员）
- `GET /api/tags` - 获取标签列表
- `POST /api/tags` - 创建标签（管理员）
