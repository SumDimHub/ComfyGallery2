@echo off
setlocal
title ComfyGallery 2 - Installer / Updater
echo.
echo  ComfyGallery 2 - Windows Installer / Updater
echo  Downloading and verifying the latest official release...
echo.
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\install-latest.ps1" -Mode Update
if errorlevel 1 (
  echo.
  echo Update stopped because verification failed or setup could not complete.
  pause
)
endlocal
