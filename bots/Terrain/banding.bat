@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo.
echo  UJI BANDING BUTA - TERRAIN
echo  ---------------------------
echo  1. Mulai sesi baru (menjalankan semua model, lalu membuat berkas bacaan)
echo  2. Lanjutkan sesi yang terputus
echo  3. Rekap (setelah Ibu mengisi baca.txt)
echo.
set /p pilih=Pilih 1, 2, atau 3 lalu Enter: 
if "%pilih%"=="1" set mode=baru
if "%pilih%"=="2" set mode=lanjut
if "%pilih%"=="3" set mode=rekap
if "%mode%"=="" goto selesai
where py >nul 2>nul
if %errorlevel%==0 (
  py uji_banding.py %mode%
  goto selesai
)
python uji_banding.py %mode%
:selesai
echo.
pause
