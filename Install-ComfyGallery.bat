@echo off
setlocal
title ComfyGallery 2 - Installer
echo.
echo  ComfyGallery 2 - Windows Installer
echo  Downloading and verifying the latest official release...
echo.
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\install-latest.ps1" -Mode Install
if errorlevel 1 (
  echo.
  echo Installation stopped because verification failed or setup could not complete.
  pause
)
endlocal
