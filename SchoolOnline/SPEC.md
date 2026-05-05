# 在线教育平台 - 项目规格说明书

## 1. 项目概述

### 项目名称
SchoolOnline - 在线教育平台

### 项目类型
全栈Web应用（前后端分离架构）

### 核心功能
一个完整的在线教育平台，支持课程管理、视频流媒体播放、学习进度追踪、断点续播和在线答题自动批改功能。

### 技术栈
- **前端**: Next.js 14 + Tailwind CSS + TypeScript
- **后端**: Django REST Framework + Python
- **数据库**: SQLite（开发环境）/ PostgreSQL（生产环境）
- **视频流媒体**: HLS (HTTP Live Streaming) 集成
- **认证**: JWT Token 认证

---

## 2. 后端架构设计

### 2.1 项目结构
```
backend/
├── manage.py
├── requirements.txt
├── schoolonline/
│   ├── __init__.py
│   ├── settings.py
│   ├── urls.py
│   └── wsgi.py
└── courses/
    ├── __init__.py
    ├── models.py          # 数据模型
    ├── serializers.py     # 序列化器
    ├── views.py           # API视图
    ├── urls.py            # 路由配置
    └── admin.py           # 后台管理
```

### 2.2 数据库模型设计

#### Course (课程模型)
| 字段名 | 类型 | 描述 |
|--------|------|------|
| id | AutoField | 主键 |
| title | CharField(200) | 课程标题 |
| description | TextField | 课程描述 |
| thumbnail | URLField | 课程封面图 |
| teacher | CharField(100) | 授课教师 |
| price | DecimalField | 课程价格 |
| is_published | BooleanField | 是否发布 |
| created_at | DateTimeField | 创建时间 |
| updated_at | DateTimeField | 更新时间 |

#### Chapter (章节模型)
| 字段名 | 类型 | 描述 |
|--------|------|------|
| id | AutoField | 主键 |
| course | ForeignKey(Course) | 所属课程 |
| title | CharField(200) | 章节标题 |
| order | IntegerField | 章节顺序 |
| created_at | DateTimeField | 创建时间 |

#### Video (视频模型)
| 字段名 | 类型 | 描述 |
|--------|------|------|
| id | AutoField | 主键 |
| chapter | ForeignKey(Chapter) | 所属章节 |
| title | CharField(200) | 视频标题 |
| description | TextField | 视频描述 |
| video_url | URLField | 视频URL (HLS流地址) |
| duration | IntegerField | 视频时长(秒) |
| order | IntegerField | 视频顺序 |
| created_at | DateTimeField | 创建时间 |

#### Question (题目模型)
| 字段名 | 类型 | 描述 |
|--------|------|------|
| id | AutoField | 主键 |
| video | ForeignKey(Video) | 关联视频 |
| question_type | CharField | 题目类型 (choice/true_false/blank) |
| question_text | TextField | 题目内容 |
| options | JSONField | 选项内容(选择题) |
| correct_answer | TextField | 正确答案 |
| explanation | TextField | 答案解析 |
| score | IntegerField | 分值 |
| order | IntegerField | 题目顺序 |

#### LearningProgress (学习进度模型)
| 字段名 | 类型 | 描述 |
|--------|------|------|
| id | AutoField | 主键 |
| user | ForeignKey(User) | 用户 |
| video | ForeignKey(Video) | 视频 |
| progress | FloatField | 播放进度(百分比) |
| last_position | IntegerField | 上次播放位置(秒) |
| is_completed | BooleanField | 是否完成 |
| updated_at | DateTimeField | 更新时间 |

#### QuizAttempt (答题记录模型)
| 字段名 | 类型 | 描述 |
|--------|------|------|
| id | AutoField | 主键 |
| user | ForeignKey(User) | 用户 |
| video | ForeignKey(Video) | 视频 |
| answers | JSONField | 用户答案 |
| score | IntegerField | 得分 |
| total_score | IntegerField | 总分 |
| is_passed | BooleanField | 是否通过 |
| submitted_at | DateTimeField | 提交时间 |

### 2.3 API接口设计

#### 课程相关接口
- `GET /api/courses/` - 获取课程列表
- `GET /api/courses/{id}/` - 获取课程详情
- `GET /api/courses/{id}/chapters/` - 获取课程章节列表

#### 视频相关接口
- `GET /api/videos/{id}/` - 获取视频详情
- `GET /api/videos/{id}/stream/` - 获取视频流地址
- `POST /api/videos/{id}/progress/` - 更新学习进度
- `GET /api/videos/{id}/progress/` - 获取学习进度

#### 答题相关接口
- `GET /api/videos/{id}/questions/` - 获取视频关联题目
- `POST /api/videos/{id}/submit/` - 提交答案并批改
- `GET /api/videos/{id}/attempts/` - 获取答题记录

#### 认证接口
- `POST /api/auth/register/` - 用户注册
- `POST /api/auth/login/` - 用户登录
- `POST /api/auth/refresh/` - 刷新Token

---

## 3. 前端架构设计

### 3.1 项目结构
```
frontend/
├── package.json
├── tailwind.config.js
├── tsconfig.json
├── next.config.js
├── src/
│   ├── app/
│   │   ├── layout.tsx
│   │   ├── page.tsx
│   │   ├── courses/
│   │   │   ├── page.tsx          # 课程列表页
│   │   │   └── [courseId]/
│   │   │       └── page.tsx     # 课程详情页
│   │   ├── video/
│   │   │   └── [videoId]/
│   │   │       └── page.tsx     # 视频播放页
│   │   └── api/
│   ├── components/
│   │   ├── VideoPlayer.tsx
│   │   ├── CourseCard.tsx
│   │   ├── ChapterList.tsx
│   │   ├── QuestionForm.tsx
│   │   └── ProgressBar.tsx
│   ├── hooks/
│   │   ├── useVideoPlayer.ts
│   │   └── useProgress.ts
│   ├── services/
│   │   └── api.ts
│   └── types/
│       └── index.ts
```

### 3.2 页面设计

#### 课程列表页
- 展示所有已发布课程
- 课程卡片包含：封面图、标题、教师、价格
- 支持按价格、发布时间筛选

#### 课程详情页
- 课程封面和基本信息
- 章节列表（折叠/展开）
- 每个章节下的视频列表
- 显示学习进度

#### 视频播放页
- HLS视频播放器
- 播放进度条和断点续播
- 倍速播放控制
- 视频相关题目展示
- 学习进度自动保存

#### 答题页面
- 题目展示（选择题、判断题、填空题）
- 答案选择/输入
- 提交后自动批改
- 显示得分和正确答案

### 3.3 核心组件

#### VideoPlayer 组件
- 使用 video.js 或原生 HTML5 Video
- 支持 HLS 流媒体播放
- 自定义进度条控制
- 键盘快捷键支持
- 断点续播功能

#### ProgressBar 组件
- 显示当前播放进度
- 显示已观看部分
- 点击跳转功能

#### QuestionForm 组件
- 题目渲染（根据类型）
- 答案收集
- 表单验证

---

## 4. 视频流媒体方案

### 4.1 HLS 流媒体集成
- 后端提供 HLS 流的 `.m3u8` 播放列表地址
- 前端使用 video.js 或 hls.js 播放
- 支持多码率自适应

### 4.2 断点续播实现
- 每10秒保存一次播放位置到后端
- 用户重新进入时从上次位置开始播放
- 记录 `last_position` 字段

### 4.3 进度追踪
- 实时更新观看进度
- 完成80%以上标记为已完成
- 显示完成状态

---

## 5. 答题与自动批改

### 5.1 题目类型
1. **选择题** - 单选/多选
2. **判断题** - 对/错
3. **填空题** - 文本输入

### 5.2 自动批改规则
- 选择题：自动比对答案
- 判断题：自动比对答案
- 填空题：支持模糊匹配（可选）
- 实时计算总分

### 5.3 答题记录
- 保存用户每次答题记录
- 支持查看历史答题
- 显示正确率和用时

---

## 6. 认证与授权

### 6.1 JWT认证
- Access Token（短期有效）
- Refresh Token（长期有效）
- Token自动刷新

### 6.2 用户角色
- **学生**：观看视频、答题、查看进度
- **教师**：管理课程、章节、视频
- **管理员**：全部权限

---

## 7. 项目部署

### 7.1 开发环境
- 后端：Django开发服务器 (8000端口)
- 前端：Next.js开发服务器 (3000端口)
- 数据库：SQLite

### 7.2 生产环境建议
- 后端：Gunicorn + Nginx
- 前端：Next.js静态导出 或 Vercel
- 数据库：PostgreSQL
- 视频：专业流媒体服务器或CDN

---

## 8. 开发优先级

### 第一阶段（核心功能）
1. ✅ Django项目搭建和数据库模型
2. ✅ 课程和章节管理API
3. ✅ 视频播放API
4. ✅ Next.js基础页面搭建
5. ✅ 视频播放器集成

### 第二阶段（学习功能）
1. ✅ 学习进度跟踪
2. ✅ 断点续播功能
3. ✅ 答题系统
4. ✅ 自动批改

### 第三阶段（完善功能）
1. 用户认证系统
2. 前端UI优化
3. 错误处理完善
4. 性能优化

---

## 9. 技术要点

### 后端要点
- Django REST Framework 序列化
- JWT认证实现
- HLS视频流地址管理
- 进度数据的实时更新

### 前端要点
- Next.js App Router使用
- Tailwind CSS响应式设计
- HLS.js视频播放集成
- 播放进度的本地+服务端同步
- React Hook Form处理表单

### 视频技术
- HLS协议理解
- m3u8播放列表解析
- 视频进度计算
- 断点续播的URL参数传递
