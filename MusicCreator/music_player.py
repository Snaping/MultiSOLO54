#!/usr/bin/env python3
# -*- coding: utf-8 -*-

import os
import sys
import requests

sys.stdout.reconfigure(encoding='utf-8')

from PyQt5.QtMultimedia import QMediaPlayer, QMediaContent
from PyQt5.QtCore import QUrl

class MusicPlayer:
    def __init__(self):
        self.player = QMediaPlayer()
        self.is_playing = False

    def load_audio(self, file_path):
        try:
            url = QUrl.fromLocalFile(os.path.abspath(file_path))
            content = QMediaContent(url)
            self.player.setMedia(content)
            return True
        except Exception as e:
            print(f"加载音频失败: {e}")
            return False

    def play(self):
        self.player.play()
        self.is_playing = True

    def pause(self):
        self.player.pause()
        self.is_playing = False

    def stop(self):
        self.player.stop()
        self.is_playing = False

    def set_volume(self, volume):
        self.player.setVolume(volume)

    def get_volume(self):
        return self.player.volume()

class MusicSearch:
    def __init__(self):
        self.lastfm_api_key = "demo_key"

    def search_music(self, query, limit=10):
        results = []
        try:
            url = "https://ws.audioscrobbler.com/2.0/"
            params = {
                "method": "track.search",
                "track": query,
                "api_key": self.lastfm_api_key,
                "format": "json",
                "limit": limit
            }
            response = requests.get(url, params=params, timeout=5)
            if response.status_code == 200:
                data = response.json()
                tracks = data.get('results', {}).get('trackmatches', {}).get('track', [])
                for track in tracks:
                    results.append({
                        'name': track.get('name'),
                        'artist': track.get('artist'),
                        'url': track.get('url')
                    })
        except Exception as e:
            print(f"搜索失败: {e}")

        if not results:
            results = self._demo_results(query)

        return results

    def _demo_results(self, query):
        demo_tracks = [
            {"name": f"{query} - Song 1", "artist": "Demo Artist 1", "url": "#"},
            {"name": f"{query} - Song 2", "artist": "Demo Artist 2", "url": "#"},
            {"name": f"{query} - Song 3", "artist": "Demo Artist 3", "url": "#"},
        ]
        return demo_tracks
