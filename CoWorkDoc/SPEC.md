# CoWorkDoc - 在线文档协作平台

## 技术栈
- **前端**: Vue3 + Quill 富文本编辑器 + Vite
- **后端**: FastAPI + WebSocket
- **数据库**: SQLite + SQLAlchemy

## 核心功能模块

### 1. 文档模块
- 创建文档（标题、内容、创建者）
- 编辑文档（实时保存）
- 版本历史（自动保存版本、支持回滚）
- 文档列表（分页、搜索）

### 2. 协作模块
- WebSocket 实时通信
- 多用户实时编辑
- 冲突处理（OT算法/最后写入胜出）
- 在线用户显示
- 光标位置同步

### 3. 权限模块
- 用户认证（JWT）
- 文档访问控制（所有者、编辑者、查看者）
- 文档共享（生成分享链接）
- 权限变更

## 数据库设计

### User 表
- id, username, password_hash, email, created_at

### Document 表
- id, title, content, owner_id, created_at, updated_at

### DocumentVersion 表
- id, document_id, content, version_number, created_by, created_at

### DocumentPermission 表
- id, document_id, user_id, permission_level, created_at

### DocumentShare 表
- id, document_id, share_token, expires_at

## API 设计

### 认证
- POST /api/auth/register
- POST /api/auth/login
- GET /api/auth/me

### 文档
- GET /api/documents
- POST /api/documents
- GET /api/documents/{id}
- PUT /api/documents/{id}
- DELETE /api/documents/{id}

### 版本
- GET /api/documents/{id}/versions
- POST /api/documents/{id}/versions
- GET /api/documents/{id}/versions/{version_id}
- POST /api/documents/{id}/versions/{version_id}/rollback

### 权限
- GET /api/documents/{id}/permissions
- POST /api/documents/{id}/permissions
- PUT /api/documents/{id}/permissions/{permission_id}
- DELETE /api/documents/{id}/permissions/{permission_id}
- POST /api/documents/{id}/share

### WebSocket
- WS /ws/{document_id}?token={jwt_token}

## 实时协作协议

### 消息类型
- `join`: 用户加入文档
- `leave`: 用户离开文档
- `operation`: 编辑操作
- `cursor`: 光标位置更新
- `sync`: 同步请求/响应
- `conflict`: 冲突通知

### 冲突处理策略
- 使用 Last-Writer-Wins 策略
- 每个操作带有时间戳和用户ID
- 服务端维护文档版本号
- 客户端定期同步最新版本