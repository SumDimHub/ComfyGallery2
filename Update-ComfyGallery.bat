@echo off
setlocal
title ComfyGallery 2 - Installer / Updater
echo.
echo  ComfyGallery 2 - Windows Installer / Updater
echo  Downloading the latest official release...
echo.
powershell.exe -NoProfile -ExecutionPolicy Bypass -Command "$ErrorActionPreference='Stop'; $r=Invoke-RestMethod -Uri 'https://api.github.com/repos/SumDimHub/ComfyGallery2/releases/latest' -Headers @{'Accept'='application/vnd.github+json';'User-Agent'='ComfyGallery-Installer'}; $a=$r.assets | Where-Object {$_.name -match '\.msi$'} | Select-Object -First 1; if(-not $a){throw 'No Windows installer is available in the latest release yet.'}; $f=Join-Path $env:TEMP $a.name; Invoke-WebRequest -Uri $a.browser_download_url -OutFile $f; Start-Process msiexec.exe -ArgumentList @('/i',$f) -Wait; Remove-Item $f -Force -ErrorAction SilentlyContinue"
if errorlevel 1 (
  echo.
  echo Installation could not continue. See the message above.
  pause
)
endlocal
