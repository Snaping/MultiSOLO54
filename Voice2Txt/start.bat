@echo off
echo ========================================
echo Voice2Txt 语音识别转写系统启动脚本
echo ========================================
echo.

cd /d "%~dp0"

echo [1/3] 检查Python环境...
python --version >nul 2>&1
if errorlevel 1 (
    echo 错误: 未找到Python，请先安装Python 3.8+
    pause
    exit /b 1
)

echo [2/3] 检查依赖包...
pip show flask >nul 2>&1
if errorlevel 1 (
    echo 正在安装依赖包...
    pip install -r requirements.txt
    if errorlevel 1 (
        echo 错误: 依赖安装失败
        pause
        exit /b 1
    )
)

echo [3/3] 启动后端服务...
echo.
echo 服务将在 http://localhost:5000 启动
echo 前端页面: frontend/index.html
echo.
echo 按 Ctrl+C 停止服务
echo.

cd backend
python app.py
