@echo off
setlocal
cd /d "%~dp0"
where npm.cmd >nul 2>&1
if errorlevel 1 (
  echo Can cai Node.js 24 kem npm. Xem HUONG-DAN.txt
  pause
  exit /b 1
)
call npm.cmd run play
if errorlevel 1 pause
