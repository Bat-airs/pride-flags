@echo off
chcp 65001 >nul
title Pride Flags - Local Server
cd /d "%~dp0"

where py >nul 2>nul
if %errorlevel%==0 goto use_py

where python >nul 2>nul
if %errorlevel%==0 goto use_python

echo.
echo   Python 3 not found.
echo   Install it from https://www.python.org/downloads/ and run this file again.
echo.
pause
exit /b 1

:use_py
py -3 serve.py %*
set "RC=%errorlevel%"
goto finish

:use_python
python serve.py %*
set "RC=%errorlevel%"
goto finish

:finish
if not "%RC%"=="0" pause
exit /b %RC%
