# Voice2Txt - 语音识别转写系统

基于OpenAI Whisper的智能语音识别转写系统，支持多种音频格式，提供带时间戳的文本输出。

## 功能特性

- **音频处理模块**
  - 支持多种音频格式：MP3, WAV, M4A, FLAC, OGG, WMA, AAC
  - 自动格式转换为WAV (16kHz, 单声道)
  - 降噪处理

- **语音识别模块**
  - 基于OpenAI Whisper模型
  - 支持多语言识别：中文、英文、日文、韩文等
  - 自动检测语言

- **后处理模块**
  - 标点符号恢复
  - 时间戳对齐
  - 多种导出格式：JSON, SRT, VTT

## 项目结构

```
Voice2Txt/
├── backend/
│   ├── app.py              # Flask API接口
│   ├── audio_processor.py  # 音频处理模块
│   ├── whisper_model.py    # Whisper识别模块
│   └── post_processor.py   # 后处理模块
├── frontend/
│   ├── index.html          # 前端页面
│   └── js/
│       └── app.js          # 前端逻辑
├── uploads/                # 音频文件上传目录
└── requirements.txt       # Python依赖
```

## 快速开始

### 1. 安装依赖

```bash
pip install -r requirements.txt
```

### 2. 启动服务

Windows:
```bash
start.bat
```

或手动启动:
```bash
cd backend
python app.py
```

### 3. 访问系统

打开浏览器访问: `http://localhost:5000`

## API接口

### 健康检查
```
GET /api/health
```

### 上传音频
```
POST /api/upload
Content-Type: multipart/form-data

file: 音频文件
```

### 开始转写
```
POST /api/transcribe/{task_id}
Content-Type: application/json

{
    "language": "zh",    // 识别语言
    "denoise": true     // 是否降噪
}
```

### 获取状态
```
GET /api/status/{task_id}
```

### 导出结果
```
GET /api/export/{task_id}?format=json|srt|vtt
```

### 支持的格式
```
GET /api/formats
```

## 配置说明

### Whisper模型大小

在 `backend/app.py` 中可以修改模型大小:

```python
transcription_service = TranscriptionService(model_size='base')  # 可选: tiny, base, small, medium, large
```

### 音频处理参数

- `denoise`: 是否启用降噪 (默认: true)
- `frame_rate`: 采样率 (默认: 16000)
- `channels`: 声道数 (默认: 1, 单声道)

## 系统要求

- Python 3.8+
- CUDA (可选，用于GPU加速)
- 至少4GB RAM
- 约10GB磁盘空间 (用于模型文件)

## 依赖说明

- Flask: Web框架
- Whisper: OpenAI语音识别模型
- Pydub: 音频格式处理
- Noisereduce: 降噪处理
- Torch: 深度学习框架

## 导出格式

### JSON格式
```json
{
    "text": "完整转写文本",
    "segments": [
        {
            "start": 0.0,
            "end": 5.5,
            "text": "这是第一个片段"
        }
    ],
    "language": "zh",
    "duration": 120.5
}
```

### SRT格式
```
1
00:00:00,000 --> 00:00:05,500
这是第一个片段

2
00:00:06,000 --> 00:00:12,300
这是第二个片段
```

### VTT格式
```
WEBVTT

1
00:00:00.000 --> 00:00:05.500
这是第一个片段

2
00:00:06.000 --> 00:00:12.300
这是第二个片段
```

## License

MIT License
