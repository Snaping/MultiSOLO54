@echo off
echo 启动 SchoolOnline 后端服务...
cd backend
call venv\Scripts\activate
python manage.py runserver
