@echo off
setlocal
title ComfyGallery 2 Installer / Updater
echo.
echo  ComfyGallery 2 - Windows Installer
echo  Downloading the latest official release...
echo.
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\Install-Or-Update.ps1"
if errorlevel 1 (
  echo.
  echo Installation could not continue. See the message above.
  pause
)
endlocal
