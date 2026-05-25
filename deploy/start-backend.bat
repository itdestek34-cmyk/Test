@echo off
REM Backend'i baslatma scripti - Manuel calistirma icin
title Target Envanter Backend (Port 8001)
cd /d "%~dp0\..\backend"
call venv\Scripts\activate.bat
python -m uvicorn server:app --host 0.0.0.0 --port 8001
pause
