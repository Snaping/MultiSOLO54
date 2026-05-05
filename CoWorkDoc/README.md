# CoWorkDoc - 在线文档协作平台

## 项目结构

```
CoWorkDoc/
├── backend/              # FastAPI 后端
│   ├── app/
│   │   ├── api/          # API 路由
│   │   ├── core/         # 核心配置
│   │   ├── models/       # 数据库模型
│   │   ├── schemas/      # Pydantic 模型
│   │   ├── services/    # 业务服务
│   │   └── main.py       # 应用入口
│   └── requirements.txt
├── frontend/             # Vue3 前端
│   ├── src/
│   │   ├── components/   # 组件
│   │   ├── views/       # 页面视图
│   │   ├── router/      # 路由配置
│   │   ├── stores/      # Pinia 状态管理
│   │   └── services/    # API 服务
│   ├── package.json
│   └── vite.config.js
└── SPEC.md              # 项目规格说明
```

## 快速开始

### 后端启动

```bash
cd backend
pip install -r requirements.txt
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

### 前端启动

```bash
cd frontend
npm install
npm run dev
```

## 功能特性

### 文档模块
- 创建、编辑、删除文档
- 文档列表和搜索
- 版本历史管理
- 版本回滚

### 协作模块
- WebSocket 实时通信
- 多用户实时编辑
- 冲突处理（Last-Writer-Wins）
- 在线用户显示
- 光标位置同步

### 权限模块
- 用户认证（JWT）
- 文档访问控制（所有者、编辑者、查看者）
- 文档共享（生成分享链接）
- 权限管理

## API 端点

### 认证
- POST /api/auth/register - 用户注册
- POST /api/auth/login - 用户登录
- GET /api/auth/me - 获取当前用户

### 文档
- GET /api/documents - 文档列表
- POST /api/documents - 创建文档
- GET /api/documents/{id} - 获取文档
- PUT /api/documents/{id} - 更新文档
- DELETE /api/documents/{id} - 删除文档

### 版本
- GET /api/documents/{id}/versions - 版本列表
- POST /api/documents/{id}/versions - 创建版本
- POST /api/documents/{id}/versions/{version_id}/rollback - 回滚版本

### 权限
- GET /api/documents/{id}/permissions - 权限列表
- POST /api/documents/{id}/permissions - 添加权限
- POST /api/documents/{id}/permissions/share - 生成分享链接

### WebSocket
- WS /ws/{document_id}?token={jwt_token}
