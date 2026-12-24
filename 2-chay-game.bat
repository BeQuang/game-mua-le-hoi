@echo off
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Chua co Node.js. Hay cai ban LTS tai https://nodejs.org roi chay lai file nay.
  pause
  exit /b 1
)
if not exist node_modules (
  echo Hay chay 1-cai-dat.bat truoc.
  pause
  exit /b 1
)
call npm run dev
pause
