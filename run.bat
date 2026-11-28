@echo off
setlocal
cd /d "%~dp0"
title MovieFlow - All-In-One Application Runner
python run.py %*
endlocal
