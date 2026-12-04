@echo off
chcp 65001 >nul
cd /d "%~dp0"
title 更新简历并发布

echo ============================================
echo   更新公开简历并发布到 GitHub
echo ============================================
echo.

set "PDF=%~1"
if not defined PDF set /p "PDF=把新的简历 PDF 拖到这个窗口，然后按回车: "

python tools\update_resume.py "%PDF%"

echo.
pause
