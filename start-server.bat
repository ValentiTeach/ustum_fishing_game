@echo off
chcp 65001 >nul
rem Windows: двічі клацни цей файл, щоб запустити сервер гри для Wi-Fi.
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Не знайдено Node.js. Встанови його з https://nodejs.org і запусти цей файл знову.
  pause
  exit /b 1
)
node server\server.js
pause
