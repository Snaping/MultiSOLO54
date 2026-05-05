#!/usr/bin/env python3
# -*- coding: utf-8 -*-

import sys
import os
from PyQt5.QtWidgets import (
    QApplication, QMainWindow, QTabWidget, QWidget, QVBoxLayout, QHBoxLayout,
    QLabel, QLineEdit, QPushButton, QComboBox, QSlider, QTextEdit,
    QFileDialog, QMessageBox, QListWidget, QListWidgetItem, QProgressBar,
    QSpacerItem, QSizePolicy, QSplitter
)
from PyQt5.QtCore import Qt, QThread, pyqtSignal, QTimer
from PyQt5.QtGui import QIcon

sys.stdout.reconfigure(encoding='utf-8')

from lyrics_generator import LyricsGenerator
from music_composer import MusicComposer
from music_player import MusicPlayer, MusicSearch

class LyricsGeneratorThread(QThread):
    finished = pyqtSignal(str)
    error = pyqtSignal(str)

    def __init__(self, theme, style, length):
        super().__init__()
        self.theme = theme
        self.style = style
        self.length = length

    def run(self):
        try:
            generator = LyricsGenerator()
            lyrics = generator.generate_lyrics(self.theme, self.style, self.length)
            self.finished.emit(lyrics)
        except Exception as e:
            self.error.emit(str(e))

class MusicComposerThread(QThread):
    finished = pyqtSignal(str)
    error = pyqtSignal(str)

    def __init__(self, scale, key_name, tempo, mode='melody'):
        super().__init__()
        self.scale = scale
        self.key_name = key_name
        self.tempo = tempo
        self.mode = mode

    def run(self):
        try:
            composer = MusicComposer()
            if self.mode == 'melody':
                melody = composer.generate_melody(self.scale, length=32, tempo_bpm=self.tempo)
                midi_path = composer.save_midi(melody, "melody.mid")
            else:
                score = composer.compose_full_song(self.scale, self.key_name, self.tempo)
                midi_path = composer.save_midi(score, "full_song.mid")
            self.finished.emit(midi_path)
        except Exception as e:
            self.error.emit(str(e))

class DemoGeneratorThread(QThread):
    finished = pyqtSignal(str)
    error = pyqtSignal(str)

    def __init__(self, scale, key_name, tempo):
        super().__init__()
        self.scale = scale
        self.key_name = key_name
        self.tempo = tempo

    def run(self):
        try:
            composer = MusicComposer()
            score = composer.compose_full_song(self.scale, self.key_name, self.tempo)
            midi_path = composer.save_midi(score, "demo_song.mid")
            self.finished.emit(midi_path)
        except Exception as e:
            self.error.emit(str(e))

class MusicSearchThread(QThread):
    finished = pyqtSignal(list)
    error = pyqtSignal(str)

    def __init__(self, query):
        super().__init__()
        self.query = query

    def run(self):
        try:
            searcher = MusicSearch()
            results = searcher.search_music(self.query, limit=10)
            self.finished.emit(results)
        except Exception as e:
            self.error.emit(str(e))

class LyricsTab(QWidget):
    def __init__(self):
        super().__init__()
        self.init_ui()

    def init_ui(self):
        layout = QVBoxLayout()
        
        input_layout = QHBoxLayout()
        input_layout.addWidget(QLabel("歌词主题:"))
        self.theme_edit = QLineEdit()
        self.theme_edit.setPlaceholderText("例如：爱情、梦想、友情...")
        input_layout.addWidget(self.theme_edit)
        
        input_layout.addWidget(QLabel("风格:"))
        self.style_combo = QComboBox()
        self.style_combo.addItems(["流行", "摇滚", "民谣", "电子", "古典", "R&B", "嘻哈"])
        input_layout.addWidget(self.style_combo)
        
        input_layout.addWidget(QLabel("长度:"))
        self.length_combo = QComboBox()
        self.length_combo.addItems(["短", "中等", "长"])
        input_layout.addWidget(self.length_combo)
        
        self.generate_btn = QPushButton("生成歌词")
        self.generate_btn.clicked.connect(self.generate_lyrics)
        input_layout.addWidget(self.generate_btn)
        
        layout.addLayout(input_layout)
        
        self.progress_bar = QProgressBar()
        self.progress_bar.setVisible(False)
        layout.addWidget(self.progress_bar)
        
        self.lyrics_edit = QTextEdit()
        self.lyrics_edit.setReadOnly(True)
        self.lyrics_edit.setPlaceholderText("生成的歌词将显示在这里...")
        layout.addWidget(self.lyrics_edit)
        
        button_layout = QHBoxLayout()
        self.download_btn = QPushButton("下载歌词")
        self.download_btn.clicked.connect(self.download_lyrics)
        self.download_btn.setEnabled(False)
        button_layout.addWidget(self.download_btn)
        
        button_layout.addItem(QSpacerItem(40, 20, QSizePolicy.Expanding, QSizePolicy.Minimum))
        layout.addLayout(button_layout)
        
        self.setLayout(layout)
        
        self.generated_lyrics = ""

    def generate_lyrics(self):
        theme = self.theme_edit.text().strip()
        if not theme:
            QMessageBox.warning(self, "警告", "请输入歌词主题")
            return
        
        self.generate_btn.setEnabled(False)
        self.progress_bar.setVisible(True)
        self.progress_bar.setRange(0, 0)
        
        self.thread = LyricsGeneratorThread(theme, self.style_combo.currentText(), self.length_combo.currentText())
        self.thread.finished.connect(self.on_lyrics_generated)
        self.thread.error.connect(self.on_error)
        self.thread.start()

    def on_lyrics_generated(self, lyrics):
        self.generated_lyrics = lyrics
        self.lyrics_edit.setPlainText(lyrics)
        self.progress_bar.setVisible(False)
        self.generate_btn.setEnabled(True)
        self.download_btn.setEnabled(True)

    def on_error(self, error_msg):
        QMessageBox.critical(self, "错误", f"生成歌词失败: {error_msg}")
        self.progress_bar.setVisible(False)
        self.generate_btn.setEnabled(True)

    def download_lyrics(self):
        if not self.generated_lyrics:
            return
        
        file_path, _ = QFileDialog.getSaveFileName(self, "保存歌词", "lyrics.txt", "Text Files (*.txt)")
        if file_path:
            try:
                with open(file_path, 'w', encoding='utf-8') as f:
                    f.write(self.generated_lyrics)
                QMessageBox.information(self, "成功", "歌词已保存")
            except Exception as e:
                QMessageBox.critical(self, "错误", f"保存失败: {e}")

class CompositionTab(QWidget):
    def __init__(self):
        super().__init__()
        self.init_ui()

    def init_ui(self):
        layout = QVBoxLayout()
        
        settings_layout = QHBoxLayout()
        
        left_layout = QVBoxLayout()
        left_layout.addWidget(QLabel("音阶:"))
        self.scale_combo = QComboBox()
        self.scale_combo.addItems(["C大调音阶", "G大调音阶", "D大调音阶", "A小调音阶", "E小调音阶"])
        left_layout.addWidget(self.scale_combo)
        
        left_layout.addWidget(QLabel("调式:"))
        self.key_combo = QComboBox()
        self.key_combo.addItems(["C大调", "G大调", "D大调", "A小调", "E小调"])
        left_layout.addWidget(self.key_combo)
        settings_layout.addLayout(left_layout)
        
        right_layout = QVBoxLayout()
        right_layout.addWidget(QLabel("速度 (BPM):"))
        self.tempo_slider = QSlider(Qt.Horizontal)
        self.tempo_slider.setRange(60, 180)
        self.tempo_slider.setValue(120)
        self.tempo_slider.setTickPosition(QSlider.TicksBelow)
        self.tempo_slider.setTickInterval(10)
        right_layout.addWidget(self.tempo_slider)
        
        self.tempo_label = QLabel("120 BPM")
        self.tempo_label.setAlignment(Qt.AlignCenter)
        right_layout.addWidget(self.tempo_label)
        settings_layout.addLayout(right_layout)
        
        self.tempo_slider.valueChanged.connect(lambda v: self.tempo_label.setText(f"{v} BPM"))
        
        layout.addLayout(settings_layout)
        
        button_layout = QHBoxLayout()
        self.melody_btn = QPushButton("生成旋律")
        self.melody_btn.clicked.connect(lambda: self.generate_music('melody'))
        button_layout.addWidget(self.melody_btn)
        
        self.song_btn = QPushButton("生成完整歌曲")
        self.song_btn.clicked.connect(lambda: self.generate_music('song'))
        button_layout.addWidget(self.song_btn)
        
        self.play_btn = QPushButton("播放")
        self.play_btn.clicked.connect(self.play_music)
        self.play_btn.setEnabled(False)
        button_layout.addWidget(self.play_btn)
        
        layout.addLayout(button_layout)
        
        self.progress_bar = QProgressBar()
        self.progress_bar.setVisible(False)
        layout.addWidget(self.progress_bar)
        
        self.status_label = QLabel("")
        self.status_label.setAlignment(Qt.AlignCenter)
        layout.addWidget(self.status_label)
        
        self.setLayout(layout)
        
        self.current_midi = None
        self.player = MusicPlayer()

    def generate_music(self, mode):
        self.melody_btn.setEnabled(False)
        self.song_btn.setEnabled(False)
        self.progress_bar.setVisible(True)
        self.progress_bar.setRange(0, 0)
        
        self.thread = MusicComposerThread(
            self.scale_combo.currentText(),
            self.key_combo.currentText(),
            self.tempo_slider.value(),
            mode
        )
        self.thread.finished.connect(self.on_music_generated)
        self.thread.error.connect(self.on_error)
        self.thread.start()

    def on_music_generated(self, midi_path):
        self.current_midi = midi_path
        self.status_label.setText(f"文件已保存: {os.path.basename(midi_path)}")
        self.progress_bar.setVisible(False)
        self.melody_btn.setEnabled(True)
        self.song_btn.setEnabled(True)
        self.play_btn.setEnabled(True)

    def on_error(self, error_msg):
        QMessageBox.critical(self, "错误", f"生成音乐失败: {error_msg}")
        self.progress_bar.setVisible(False)
        self.melody_btn.setEnabled(True)
        self.song_btn.setEnabled(True)

    def play_music(self):
        if self.current_midi:
            if self.player.load_audio(self.current_midi):
                self.player.play()
                QMessageBox.information(self, "提示", "正在播放...")
            else:
                QMessageBox.warning(self, "警告", "无法播放该文件")

class DemoTab(QWidget):
    def __init__(self, lyrics_tab):
        super().__init__()
        self.lyrics_tab = lyrics_tab
        self.init_ui()

    def init_ui(self):
        layout = QVBoxLayout()
        
        lyrics_layout = QVBoxLayout()
        lyrics_layout.addWidget(QLabel("当前歌词:"))
        self.lyrics_display = QTextEdit()
        self.lyrics_display.setReadOnly(True)
        self.lyrics_display.setMaximumHeight(150)
        lyrics_layout.addWidget(self.lyrics_display)
        layout.addLayout(lyrics_layout)
        
        settings_layout = QHBoxLayout()
        
        left_layout = QVBoxLayout()
        left_layout.addWidget(QLabel("音阶:"))
        self.scale_combo = QComboBox()
        self.scale_combo.addItems(["C大调音阶", "G大调音阶", "D大调音阶", "A小调音阶", "E小调音阶"])
        left_layout.addWidget(self.scale_combo)
        
        left_layout.addWidget(QLabel("调式:"))
        self.key_combo = QComboBox()
        self.key_combo.addItems(["C大调", "G大调", "D大调", "A小调", "E小调"])
        left_layout.addWidget(self.key_combo)
        settings_layout.addLayout(left_layout)
        
        right_layout = QVBoxLayout()
        right_layout.addWidget(QLabel("速度 (BPM):"))
        self.tempo_slider = QSlider(Qt.Horizontal)
        self.tempo_slider.setRange(60, 180)
        self.tempo_slider.setValue(100)
        right_layout.addWidget(self.tempo_slider)
        
        self.tempo_label = QLabel("100 BPM")
        self.tempo_label.setAlignment(Qt.AlignCenter)
        right_layout.addWidget(self.tempo_label)
        settings_layout.addLayout(right_layout)
        
        self.tempo_slider.valueChanged.connect(lambda v: self.tempo_label.setText(f"{v} BPM"))
        
        layout.addLayout(settings_layout)
        
        button_layout = QHBoxLayout()
        self.refresh_btn = QPushButton("刷新歌词")
        self.refresh_btn.clicked.connect(self.refresh_lyrics)
        button_layout.addWidget(self.refresh_btn)
        
        self.generate_btn = QPushButton("生成Demo")
        self.generate_btn.clicked.connect(self.generate_demo)
        button_layout.addWidget(self.generate_btn)
        
        self.play_btn = QPushButton("播放Demo")
        self.play_btn.clicked.connect(self.play_demo)
        self.play_btn.setEnabled(False)
        button_layout.addWidget(self.play_btn)
        
        self.download_btn = QPushButton("下载Demo")
        self.download_btn.clicked.connect(self.download_demo)
        self.download_btn.setEnabled(False)
        button_layout.addWidget(self.download_btn)
        
        layout.addLayout(button_layout)
        
        self.progress_bar = QProgressBar()
        self.progress_bar.setVisible(False)
        layout.addWidget(self.progress_bar)
        
        self.status_label = QLabel("")
        self.status_label.setAlignment(Qt.AlignCenter)
        layout.addWidget(self.status_label)
        
        self.setLayout(layout)
        
        self.current_demo = None
        self.player = MusicPlayer()
        self.refresh_lyrics()

    def refresh_lyrics(self):
        if hasattr(self.lyrics_tab, 'generated_lyrics') and self.lyrics_tab.generated_lyrics:
            self.lyrics_display.setPlainText(self.lyrics_tab.generated_lyrics)
        else:
            self.lyrics_display.setPlainText("请先在歌词创作页面生成歌词")

    def generate_demo(self):
        self.generate_btn.setEnabled(False)
        self.progress_bar.setVisible(True)
        self.progress_bar.setRange(0, 0)
        
        self.thread = DemoGeneratorThread(
            self.scale_combo.currentText(),
            self.key_combo.currentText(),
            self.tempo_slider.value()
        )
        self.thread.finished.connect(self.on_demo_generated)
        self.thread.error.connect(self.on_error)
        self.thread.start()

    def on_demo_generated(self, midi_path):
        self.current_demo = midi_path
        self.status_label.setText(f"Demo已生成: {os.path.basename(midi_path)}")
        self.progress_bar.setVisible(False)
        self.generate_btn.setEnabled(True)
        self.play_btn.setEnabled(True)
        self.download_btn.setEnabled(True)

    def on_error(self, error_msg):
        QMessageBox.critical(self, "错误", f"生成Demo失败: {error_msg}")
        self.progress_bar.setVisible(False)
        self.generate_btn.setEnabled(True)

    def play_demo(self):
        if self.current_demo:
            if self.player.load_audio(self.current_demo):
                self.player.play()
                QMessageBox.information(self, "提示", "正在播放Demo...")
            else:
                QMessageBox.warning(self, "警告", "无法播放该文件")

    def download_demo(self):
        if self.current_demo:
            file_path, _ = QFileDialog.getSaveFileName(self, "保存Demo", "demo_song.mid", "MIDI Files (*.mid)")
            if file_path:
                try:
                    import shutil
                    shutil.copy(self.current_demo, file_path)
                    QMessageBox.information(self, "成功", "Demo已保存")
                except Exception as e:
                    QMessageBox.critical(self, "错误", f"保存失败: {e}")

class PlayerTab(QWidget):
    def __init__(self):
        super().__init__()
        self.init_ui()

    def init_ui(self):
        layout = QVBoxLayout()
        
        upload_layout = QHBoxLayout()
        self.upload_btn = QPushButton("上传音频文件")
        self.upload_btn.clicked.connect(self.upload_file)
        upload_layout.addWidget(self.upload_btn)
        
        self.file_label = QLabel("未选择文件")
        upload_layout.addWidget(self.file_label)
        layout.addLayout(upload_layout)
        
        output_layout = QHBoxLayout()
        output_layout.addWidget(QLabel("或从输出目录选择:"))
        
        self.file_list = QListWidget()
        self.file_list.setMaximumHeight(100)
        self.refresh_file_list()
        self.file_list.itemDoubleClicked.connect(self.select_file)
        output_layout.addWidget(self.file_list)
        
        self.refresh_list_btn = QPushButton("刷新列表")
        self.refresh_list_btn.clicked.connect(self.refresh_file_list)
        output_layout.addWidget(self.refresh_list_btn)
        layout.addLayout(output_layout)
        
        control_layout = QHBoxLayout()
        self.play_btn = QPushButton("播放")
        self.play_btn.clicked.connect(self.play_audio)
        self.play_btn.setEnabled(False)
        control_layout.addWidget(self.play_btn)
        
        self.pause_btn = QPushButton("暂停")
        self.pause_btn.clicked.connect(self.pause_audio)
        self.pause_btn.setEnabled(False)
        control_layout.addWidget(self.pause_btn)
        
        self.stop_btn = QPushButton("停止")
        self.stop_btn.clicked.connect(self.stop_audio)
        self.stop_btn.setEnabled(False)
        control_layout.addWidget(self.stop_btn)
        
        layout.addLayout(control_layout)
        
        volume_layout = QHBoxLayout()
        volume_layout.addWidget(QLabel("音量:"))
        self.volume_slider = QSlider(Qt.Horizontal)
        self.volume_slider.setRange(0, 100)
        self.volume_slider.setValue(50)
        self.volume_slider.valueChanged.connect(self.set_volume)
        volume_layout.addWidget(self.volume_slider)
        layout.addLayout(volume_layout)
        
        self.status_label = QLabel("")
        self.status_label.setAlignment(Qt.AlignCenter)
        layout.addWidget(self.status_label)
        
        self.setLayout(layout)
        
        self.player = MusicPlayer()
        self.current_file = None

    def upload_file(self):
        file_path, _ = QFileDialog.getOpenFileName(self, "选择音频文件", "", "Audio Files (*.mid *.midi *.wav)")
        if file_path:
            self.current_file = file_path
            self.file_label.setText(os.path.basename(file_path))
            self.enable_controls(True)
            self.status_label.setText(f"已加载: {os.path.basename(file_path)}")

    def refresh_file_list(self):
        self.file_list.clear()
        output_dir = "output"
        if os.path.exists(output_dir):
            files = sorted([f for f in os.listdir(output_dir) if f.endswith(('.mid', '.midi', '.wav'))])
            for f in files:
                QListWidgetItem(f, self.file_list)

    def select_file(self, item):
        self.current_file = os.path.join("output", item.text())
        self.file_label.setText(item.text())
        self.enable_controls(True)
        self.status_label.setText(f"已选择: {item.text()}")

    def enable_controls(self, enabled):
        self.play_btn.setEnabled(enabled)
        self.pause_btn.setEnabled(False)
        self.stop_btn.setEnabled(enabled)

    def play_audio(self):
        if self.current_file:
            if self.player.load_audio(self.current_file):
                self.player.play()
                self.play_btn.setEnabled(False)
                self.pause_btn.setEnabled(True)
                self.status_label.setText("正在播放...")
            else:
                QMessageBox.warning(self, "警告", "无法播放该文件")

    def pause_audio(self):
        self.player.pause()
        self.play_btn.setEnabled(True)
        self.pause_btn.setEnabled(False)
        self.status_label.setText("已暂停")

    def stop_audio(self):
        self.player.stop()
        self.play_btn.setEnabled(True)
        self.pause_btn.setEnabled(False)
        self.status_label.setText("已停止")

    def set_volume(self, volume):
        self.player.set_volume(volume)

class SearchTab(QWidget):
    def __init__(self):
        super().__init__()
        self.init_ui()

    def init_ui(self):
        layout = QVBoxLayout()
        
        search_layout = QHBoxLayout()
        search_layout.addWidget(QLabel("搜索歌曲:"))
        self.search_edit = QLineEdit()
        self.search_edit.setPlaceholderText("输入歌曲名称或歌手...")
        search_layout.addWidget(self.search_edit)
        
        self.search_btn = QPushButton("搜索")
        self.search_btn.clicked.connect(self.search_music)
        search_layout.addWidget(self.search_btn)
        
        layout.addLayout(search_layout)
        
        self.progress_bar = QProgressBar()
        self.progress_bar.setVisible(False)
        layout.addWidget(self.progress_bar)
        
        self.results_list = QListWidget()
        self.results_list.setAlternatingRowColors(True)
        layout.addWidget(self.results_list)
        
        self.setLayout(layout)

    def search_music(self):
        query = self.search_edit.text().strip()
        if not query:
            QMessageBox.warning(self, "警告", "请输入搜索关键词")
            return
        
        self.search_btn.setEnabled(False)
        self.progress_bar.setVisible(True)
        self.progress_bar.setRange(0, 0)
        self.results_list.clear()
        
        self.thread = MusicSearchThread(query)
        self.thread.finished.connect(self.on_search_finished)
        self.thread.error.connect(self.on_error)
        self.thread.start()

    def on_search_finished(self, results):
        self.progress_bar.setVisible(False)
        self.search_btn.setEnabled(True)
        
        if results:
            for track in results:
                item_text = f"{track['name']} - {track['artist']}"
                item = QListWidgetItem(item_text)
                item.setData(Qt.UserRole, track['url'])
                self.results_list.addItem(item)
        else:
            QMessageBox.information(self, "提示", "未找到相关结果")

    def on_error(self, error_msg):
        QMessageBox.critical(self, "错误", f"搜索失败: {error_msg}")
        self.progress_bar.setVisible(False)
        self.search_btn.setEnabled(True)

class MainWindow(QMainWindow):
    def __init__(self):
        super().__init__()
        self.setWindowTitle("🎵 MusicCreator - 音乐创作工具")
        self.setGeometry(100, 100, 900, 600)
        
        self.central_widget = QWidget()
        self.setCentralWidget(self.central_widget)
        self.layout = QVBoxLayout(self.central_widget)
        
        self.tab_widget = QTabWidget()
        
        self.lyrics_tab = LyricsTab()
        self.composition_tab = CompositionTab()
        self.demo_tab = DemoTab(self.lyrics_tab)
        self.player_tab = PlayerTab()
        self.search_tab = SearchTab()
        
        self.tab_widget.addTab(self.lyrics_tab, "🎤 歌词创作")
        self.tab_widget.addTab(self.composition_tab, "🎼 谱曲")
        self.tab_widget.addTab(self.demo_tab, "🎶 Demo生成")
        self.tab_widget.addTab(self.player_tab, "▶️ 音乐播放")
        self.tab_widget.addTab(self.search_tab, "🔍 音乐搜索")
        
        self.layout.addWidget(self.tab_widget)
        
        status_bar = self.statusBar()
        status_bar.showMessage("欢迎使用MusicCreator")

def main():
    app = QApplication(sys.argv)
    app.setStyle('Fusion')
    
    window = MainWindow()
    window.show()
    
    sys.exit(app.exec_())

if __name__ == '__main__':
    main()
