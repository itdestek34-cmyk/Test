@echo off
REM Frontend statik dosyalari servis etme - Manuel calistirma icin
title Target Envanter Frontend (Port 3000)
cd /d "%~dp0\..\frontend"
call serve -s build -l 3000
pause
