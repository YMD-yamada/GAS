@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo.
echo おかえり連絡 Setup App を起動します...
echo.
where node >nul 2>&1
if errorlevel 1 (
  echo [エラー] Node.js が見つかりません。
  echo https://nodejs.org/ から LTS を入れて、もう一度このファイルをダブルクリックしてください。
  echo.
  pause
  exit /b 1
)
node server.mjs
if errorlevel 1 (
  echo.
  echo 起動に失敗しました。上のメッセージを確認してください。
  pause
)
