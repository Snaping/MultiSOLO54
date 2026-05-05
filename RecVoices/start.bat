@echo off
chcp 65001 > nul
echo ========================================
echo   说话人分离系统启动脚本
echo ========================================
echo.

cd /d "%~dp0"

echo [1/3] 检查Python环境...
python --version > nul 2>&1
if errorlevel 1 (
    echo 错误: 未找到Python，请先安装Python 3.8+
    pause
    exit /b 1
)

echo [2/3] 安装后端依赖...
cd backend
pip install -r requirements.txt -q
if errorlevel 1 (
    echo 警告: 部分依赖安装失败，请手动检查
)

echo [3/3] 启动后端服务...
start "Backend API" cmd /k "python -m uvicorn main:app --host 0.0.0.0 --port 8000 --reload"

timeout /t 2 /nobreak > nul

echo.
echo ========================================
echo   启动完成！
echo ========================================
echo.
echo 后端API: http://localhost:8000
echo API文档: http://localhost:8000/docs
echo.
echo 前端文件位于 frontend 目录
echo 请使用浏览器打开: frontend/index.html
echo.
echo 按任意键退出此窗口（后端服务继续运行）...
pause > nul
