# MusicCreator - 音乐创作工具

一个集歌词创作、谱曲、Demo生成于一体的音乐创作工具。

## 功能特性

- 🎵 **歌词创作**：使用AI生成歌词
- 🎼 **谱曲功能**：自动生成旋律和伴奏
- 🎶 **Demo导出**：生成可播放的音频文件
- ▶️ **音乐播放**：内置播放器
- 🔍 **在线搜索**：搜索在线音乐资源

## 安装

```bash
pip install -r requirements.txt
```

## 配置

复制 `.env.example` 为 `.env` 并填入你的API密钥：

```bash
cp .env.example .env
```

## 运行

```bash
streamlit run app.py
```

## 技术栈

- Streamlit - Web界面
- Music21 - 音乐理论和MIDI处理
- pydub - 音频处理
- OpenAI API - 歌词生成
