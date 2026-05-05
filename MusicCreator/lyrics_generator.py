#!/usr/bin/env python3
# -*- coding: utf-8 -*-

import os
import sys
from dotenv import load_dotenv
import openai

sys.stdout.reconfigure(encoding='utf-8')
load_dotenv()

class LyricsGenerator:
    def __init__(self):
        api_key = os.getenv("OPENAI_API_KEY")
        self.client = openai.OpenAI(api_key=api_key) if api_key else None

    def generate_lyrics(self, theme, style="流行", length="中等"):
        if not self.client:
            return self._fallback_lyrics(theme, style, length)
        
        try:
            prompt = f"""请创作一首{style}风格的歌曲歌词，主题是"{theme}"。
歌词长度要求：{length}（短=1段主歌+1段副歌，中等=2段主歌+2段副歌，长=3段主歌+3段副歌+桥段）

请按以下格式输出：
[主歌1]
歌词内容...

[副歌]
歌词内容...

[主歌2]
歌词内容...

[副歌]
歌词内容...

请确保歌词有节奏感，适合演唱。"""

            response = self.client.chat.completions.create(
                model="gpt-3.5-turbo",
                messages=[{"role": "user", "content": prompt}],
                temperature=0.8,
                max_tokens=1000
            )
            return response.choices[0].message.content.strip()
        except Exception as e:
            print(f"AI生成失败: {e}")
            return self._fallback_lyrics(theme, style, length)

    def _fallback_lyrics(self, theme, style, length):
        lyrics = f"""[主歌1]
在{theme}的世界里
我寻找着旋律
每一个音符都是记忆
编织成美丽的歌曲

[副歌]
哦~ 这是{style}的节奏
让我们一起舞动
在音乐中自由遨游
让梦想飞向天空

[主歌2]
音符在指尖跳跃
旋律在心中回响
每一句歌词都是故事
记录着我们的时光

[副歌]
哦~ 这是{style}的节奏
让我们一起舞动
在音乐中自由遨游
让梦想飞向天空
"""
        return lyrics
