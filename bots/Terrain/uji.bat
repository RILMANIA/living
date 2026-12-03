@echo off
chcp 65001 >nul
cd /d "%~dp0"
where py >nul 2>nul
if %errorlevel%==0 (
  py uji_pertanyaan.py
  goto selesai
)
python uji_pertanyaan.py
:selesai
echo.
pause
