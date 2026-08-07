#Requires -Version 5.1
$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot

Write-Host ''
Write-Host 'おかえり連絡 Setup App を起動します...' -ForegroundColor Green
Write-Host ''

if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
  Write-Host '[エラー] Node.js が見つかりません。' -ForegroundColor Red
  Write-Host 'https://nodejs.org/ から LTS を入れて、もう一度実行してください。'
  Read-Host 'Enter で閉じる'
  exit 1
}

node server.mjs
