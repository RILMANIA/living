@echo off
chcp 65001 >nul
cd /d "%~dp0"
where py >nul 2>nul
if %errorlevel%==0 (
  py terrain_server.py
  goto selesai
)
where python >nul 2>nul
if %errorlevel%==0 (
  python terrain_server.py
  goto selesai
)
echo.
echo Python tidak ditemukan oleh Windows.
echo Mohon kabari Claude, nanti dicarikan jalan lain.
:selesai
echo.
pause
