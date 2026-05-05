@echo off
chcp 65001 >nul
echo ====================================
echo   MusicCreator - 音乐创作工具
echo ====================================
echo.

echo 正在检查依赖...
pip install -r requirements.txt

echo.
echo 正在启动应用...
echo.
python main.py

pause
