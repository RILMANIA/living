@echo off
chcp 65001 >nul
rem LIVING v12 - satu klik: menyalakan Ollama (bila belum), bot Suwung, bot Terrain, dan situs.
cd /d "%~dp0"
set PY=
where py >nul 2>nul && set PY=py
if "%PY%"=="" (where python >nul 2>nul && set PY=python)
if "%PY%"=="" (
  echo Python tidak ditemukan oleh Windows. Mohon kabari Claude.
  pause
  exit /b 1
)
rem --- Ollama: nyalakan bila belum jalan ---
tasklist /FI "IMAGENAME eq ollama.exe" 2>nul | find /I "ollama.exe" >nul
if errorlevel 1 (
  if exist "D:\Ollama\ollama.exe" (
    start "Ollama" /min "D:\Ollama\ollama.exe" serve
  ) else if exist "%LOCALAPPDATA%\Programs\Ollama\ollama.exe" (
    start "Ollama" /min "%LOCALAPPDATA%\Programs\Ollama\ollama.exe" serve
  ) else (
    echo Ollama tidak ditemukan. Nyalakan Ollama sendiri, lalu klik jalankan.bat lagi.
  )
  timeout /t 4 >nul
)
rem --- dua bot ---
start "SUWUNG bot (8765)" /d "%~dp0bots\Suwung" cmd /k %PY% suwung_server.py --tanpa-browser
start "TERRAIN bot (8766)" /d "%~dp0bots\Terrain" cmd /k %PY% terrain_server.py --tanpa-browser
timeout /t 3 >nul
rem --- situs (jendela ini; biarkan terbuka) ---
%PY% serve.py
pause
