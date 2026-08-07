@echo off
chcp 65001 >nul
cd /d "%~dp0setup-app"
if not exist "Start-Setup.cmd" (
  echo setup-app フォルダが見つかりません。ZIPを解凍したあと、このファイルを実行してください。
  pause
  exit /b 1
)
call Start-Setup.cmd
