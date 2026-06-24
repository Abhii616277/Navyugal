@echo off
cd /d "%~dp0"
echo ==============================================
echo  NAVYUGAL ADMIN PORTAL - FASTAPI BACKEND
echo ==============================================
echo.

rem Check if python is available
where python >nul 2>nul
if errorlevel 1 (
    echo [ERROR] Python was not found in your PATH. Please install Python 3.9+ and add it to PATH.
    pause
    exit /b
)

echo [INFO] Starting FastAPI server on http://localhost:8000
echo [INFO] Press Ctrl+C to stop the server.
echo.

python -m uvicorn main:app --host 127.0.0.1 --port 8000 --reload
pause
