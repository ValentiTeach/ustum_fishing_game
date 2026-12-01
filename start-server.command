#!/usr/bin/env sh
# macOS: двічі клацни цей файл у Finder, щоб запустити сервер гри для Wi-Fi.
# Потрібен Node.js 18+:  Termux → pkg install nodejs ;  Ubuntu → sudo apt install nodejs
cd "$(dirname "$0")" || exit 1
if ! command -v node >/dev/null 2>&1; then
  echo "Не знайдено Node.js. Встанови його з https://nodejs.org (або в Termux: pkg install nodejs) і запусти знову."
  exit 1
fi
exec node server/server.js
