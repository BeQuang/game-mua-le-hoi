@echo off
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Chua co Node.js. Hay cai ban LTS tai https://nodejs.org roi chay lai file nay.
  pause
  exit /b 1
)
call npm ci
if errorlevel 1 (echo CAI DAT LOI. Xem thong bao o tren.) else (echo Xong. Mo file 2-chay-game.bat de choi.)
pause
