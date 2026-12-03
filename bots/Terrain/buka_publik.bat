@echo off
chcp 65001 >nul
set CF=D:\cloudflared\cloudflared.exe
if not exist "%CF%" (
  echo cloudflared.exe belum ditemukan di D:\cloudflared\
  echo Baca BACA_DULU_TEMAN.txt, langkah 1.
  pause
  exit /b
)
echo.
echo Mencari alamat publik. Tunggu beberapa detik.
echo Salin alamat yang berakhiran .trycloudflare.com dan kirim ke teman bersama kode akses.
echo Biarkan jendela ini terbuka selama teman memakai Terrain. Tutup jendela ini untuk berhenti.
echo.
"%CF%" tunnel --url http://127.0.0.1:8766
pause
