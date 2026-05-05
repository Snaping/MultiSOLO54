@echo off
echo ========================================
echo  SchoolOnline 项目启动脚本
echo ========================================
echo.

echo [1/3] 初始化后端...
cd backend
if not exist venv (
    echo 创建虚拟环境...
    python -m venv venv
)
call venv\Scripts\activate

echo 安装依赖...
pip install -r requirements.txt

echo 数据库迁移...
python manage.py makemigrations
python manage.py migrate

echo 创建示例数据...
python manage.py create_sample_data

echo.
echo [2/3] 初始化前端...
cd ..\frontend
if not exist node_modules (
    echo 安装前端依赖...
    call npm install
)

echo.
echo ========================================
echo  初始化完成！
echo ========================================
echo.
echo 启动后端: cd backend ^&^& venv\Scripts\activate ^&^& python manage.py runserver
echo 启动前端: cd frontend ^&^& npm run dev
echo.
pause
