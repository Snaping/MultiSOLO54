@echo off
echo ===================================
echo Text Classification API - Windows
echo ===================================
echo.

echo [1/3] Checking Python installation...
python --version >nul 2>&1
if errorlevel 1 (
    echo ERROR: Python is not installed or not in PATH
    pause
    exit /b 1
)

echo [2/3] Installing dependencies...
pip install -r requirements.txt -q
if errorlevel 1 (
    echo ERROR: Failed to install dependencies
    pause
    exit /b 1
)

echo [3/3] Starting API server...
echo.
echo Starting FastAPI server on http://localhost:8000
echo API documentation: http://localhost:8000/docs
echo Web interface: http://localhost:8000/
echo.
echo Press Ctrl+C to stop the server
echo.

python api.py
