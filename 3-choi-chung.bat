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
echo Dang dung game, cho mot chut...
call npm run build
if errorlevel 1 (
  echo Dung game chua duoc. Hay chup man hinh nay lai.
  pause
  exit /b 1
)
echo Neu Windows hoi quyen mang, chon Allow cho mang rieng.
node may-chu.mjs
pause
