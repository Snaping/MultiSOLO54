@echo off
chcp 65001 > nul
echo 启动前端服务器...
cd /d "%~dp0\frontend"
python -m http.server 3000
