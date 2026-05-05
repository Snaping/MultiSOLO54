# 说话人分离系统 (Speaker Diarization)

多人对话语音分离系统，支持音频/视频文件上传，自动识别并分离不同说话人。

## 功能特性

- 🎤 **多格式支持**: MP3, WAV, M4A, MP4, AVI, MOV, FLAC
- 👥 **说话人分离**: 使用 pyannote.audio Diarization 模型
- 📊 **时间线可视化**: 直观展示各说话人的发言时段
- ✏️ **对话标注**: 可编辑说话人名称和文本内容
- 📥 **结果导出**: 导出JSON格式的分离结果

## 项目结构

```
RecVoices/
├── backend/
│   ├── main.py          # FastAPI 主应用
│   ├── diarization.py   # 说话人分离核心逻辑
│   ├── audio_utils.py   # 音频格式转换工具
│   └── requirements.txt # Python依赖
├── frontend/
│   ├── index.html       # 主页面
│   ├── styles.css       # 样式文件
│   └── app.js           # 前端逻辑
└── start.bat            # 快速启动脚本
```

## 快速开始

### 方式一: 一键启动 (Windows)

直接运行 `start.bat` 脚本

### 方式二: 手动启动

**1. 安装后端依赖**

```bash
cd backend
pip install -r requirements.txt
```

**2. 启动后端服务**

```bash
cd backend
python -m uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```

**3. 打开前端**

在浏览器中打开 `frontend/index.html`

## 使用说明

1. 点击上传区域或拖拽文件上传音频/视频
2. 系统自动进行说话人分离处理
3. 在结果页面查看时间线和分离结果
4. 点击任意片段可编辑说话人名称和添加文本标注
5. 导出按钮可导出完整结果

## 技术栈

- **后端**: Python 3.8+, FastAPI, pyannote.audio, PyTorch
- **前端**: HTML5, CSS3, Vanilla JavaScript
- **模型**: pyannote/speaker-diarization-3.1

## 依赖说明

- `pyannote.audio`: 说话人分离模型
- `torch`: PyTorch深度学习框架
- `fastapi`: 异步API框架
- `ffmpeg`: 音视频格式转换（需安装）

## 注意事项

- 首次运行会自动下载模型（约500MB）
- 建议使用NVIDIA GPU加速处理
- 视频文件只处理音频部分
