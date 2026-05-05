# SchoolOnline - 在线教育平台

一个完整的在线教育平台，支持课程管理、视频流媒体播放、学习进度追踪和在线答题功能。

## 技术栈

- **前端**: Next.js 14 + Tailwind CSS + TypeScript
- **后端**: Django REST Framework + Python
- **视频流媒体**: HLS (HTTP Live Streaming)

## 快速开始

### 方法一：使用启动脚本（推荐）

```bash
# Windows
init.bat

# 分别启动服务
start_backend.bat
start_frontend.bat
```

### 方法二：手动启动

#### 后端启动

```bash
cd backend

# 创建虚拟环境
python -m venv venv
call venv\Scripts\activate

# 安装依赖
pip install -r requirements.txt

# 迁移数据库
python manage.py makemigrations
python manage.py migrate

# 创建示例数据
python manage.py create_sample_data

# 启动开发服务器
python manage.py runserver
```

后端服务运行在: http://localhost:8000
后台管理: http://localhost:8000/admin

#### 前端启动

```bash
cd frontend

# 安装依赖
npm install

# 启动开发服务器
npm run dev
```

前端服务运行在: http://localhost:3000

## 主要功能

### 课程管理
- 课程列表展示
- 课程详情查看
- 章节和视频结构

### 视频播放
- HLS流媒体播放
- 学习进度追踪
- 断点续播功能
- 倍速播放控制

### 在线答题
- 选择题、判断题、填空题
- 自动批改
- 答题记录保存

## API接口

- `GET /api/courses/` - 获取课程列表
- `GET /api/courses/{id}/` - 获取课程详情
- `GET /api/videos/{id}/` - 获取视频详情
- `GET /api/videos/{id}/stream/` - 获取视频流地址
- `POST /api/videos/{id}/progress/` - 更新学习进度
- `GET /api/videos/{id}/questions/` - 获取视频题目
- `POST /api/videos/{id}/submit/` - 提交答题答案
- `POST /api/auth/register/` - 用户注册
- `POST /api/auth/login/` - 用户登录
