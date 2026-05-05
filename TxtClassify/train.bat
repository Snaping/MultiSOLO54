@echo off
echo ====================================
echo BERT Training - Windows
echo ====================================
echo.

echo [1/3] Checking Python installation...
python --version >nul 2>&1
if errorlevel 1 (
    echo ERROR: Python is not installed or not in PATH
    pause
    exit /b 1
)

echo [2/3] Installing dependencies (if needed)...
pip install -r requirements.txt -q

echo [3/3] Starting training...
echo.

python train.py

echo.
echo Training complete!
echo.
pause
