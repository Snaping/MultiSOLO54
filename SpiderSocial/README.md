# 社交媒体情感分析系统

基于 Python + Vue3 的社交媒体情感分析系统，支持微博/抖音评论爬取、情感分析和可视化展示。

## 技术栈

### 后端
- **框架**: FastAPI
- **数据库**: MongoDB
- **情感分析**: Transformers + PyTorch
- **爬虫**: aiohttp + BeautifulSoup

### 前端
- **框架**: Vue3 + Vite
- **UI组件**: Element Plus
- **可视化**: ECharts
- **HTTP客户端**: Axios

## 项目结构

```
SpiderSocial/
├── backend/                    # 后端服务
│   ├── database/              # 数据库配置
│   │   ├── __init__.py
│   │   └── mongo.py           # MongoDB连接
│   ├── models/                # 数据模型
│   │   ├── __init__.py
│   │   └── schemas.py         # Pydantic模型定义
│   ├── routes/                # API路由
│   │   ├── __init__.py
│   │   ├── analysis.py        # 数据分析接口
│   │   ├── crawler.py         # 爬虫接口
│   │   └── sentiment.py       # 情感分析接口
│   ├── services/              # 业务服务
│   │   ├── __init__.py
│   │   ├── crawler.py         # 爬虫服务
│   │   └── sentiment_analyzer.py  # 情感分析服务
│   ├── .env                   # 环境变量
│   ├── main.py                # 服务入口
│   ├── requirements.txt       # 依赖列表
│   └── startup.py             # 启动脚本
└── frontend/                  # 前端界面
    ├── src/
    │   ├── components/
    │   │   ├── AnalysisPanel.vue      # 情感分析面板
    │   │   ├── CrawlerPanel.vue       # 数据采集面板
    │   │   └── VisualizationPanel.vue # 可视化面板
    │   ├── App.vue
    │   └── main.js
    ├── index.html
    ├── package.json
    └── vite.config.js
```

## 快速开始

### 环境要求
- Python >= 3.8
- Node.js >= 16
- MongoDB >= 4.0

### 后端启动

```bash
# 进入后端目录
cd backend

# 安装依赖
pip install -r requirements.txt

# 启动服务
python startup.py
```

服务将在 http://localhost:8000 启动

### 前端启动

```bash
# 进入前端目录
cd frontend

# 安装依赖
npm install

# 启动开发服务器
npm run dev
```

前端将在 http://localhost:5173 启动

## API接口

### 数据采集
- `POST /api/crawler/weibo?url=xxx` - 爬取微博评论
- `POST /api/crawler/douyin?url=xxx` - 爬取抖音评论

### 情感分析
- `POST /api/sentiment/analyze?text=xxx` - 单条情感分析
- `POST /api/sentiment/batch` - 批量情感分析

### 数据分析
- `GET /api/analysis/comments` - 获取评论列表
- `GET /api/analysis/sentiment-stats` - 获取情感统计
- `GET /api/analysis/trend` - 获取情感趋势

## 功能特性

1. **数据采集模块**
   - 支持微博评论爬取
   - 支持抖音评论爬取
   - 自动进行情感分析

2. **情感分析模块**
   - 基于预训练RoBERTa模型
   - 支持单条和批量分析
   - 返回情感得分和概率分布

3. **可视化模块**
   - 情感统计展示
   - 饼图/柱状图分布
   - 情感趋势折线图
   - 评论列表展示

## 情感分析模型

使用 `uer/roberta-base-finetuned-chinanews-chinese-sentiment` 预训练模型，支持三类情感分类：
- positive (正面)
- negative (负面)
- neutral (中性)