@echo off
setlocal EnableDelayedExpansion
title ComfyGallery 2 - Update
set "REPO=DimmSum88/ComfyGallery2"
set "DOWNLOAD_DIR=%TEMP%\ComfyGallery2-Update"
where gh >nul 2>&1
if errorlevel 1 goto browser
gh auth status >nul 2>&1
if errorlevel 1 goto browser
if not exist "%DOWNLOAD_DIR%" mkdir "%DOWNLOAD_DIR%"
gh release download --repo "%REPO%" --pattern "*.msi" --dir "%DOWNLOAD_DIR%" --clobber
if errorlevel 1 goto browser
for %%F in ("%DOWNLOAD_DIR%\*.msi") do (
  if exist "%%~fF" (
    start /wait msiexec.exe /i "%%~fF"
    exit /b !errorlevel!
  )
)
:browser
start "" "https://github.com/%REPO%/releases"
echo.
echo GitHub Releases opened. Sign in, download the latest MSI, and run it to update ComfyGallery 2.
pause
