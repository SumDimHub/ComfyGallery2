
@echo off
TITLE ComfyGallery 2 Launcher
COLOR 0A

echo ===================================================
echo           ComfyGallery 2 - Standalone
echo ===================================================
echo.
echo [INFO] Checking environment...
echo.

if exist "comfy-gallery-2.exe" (
    echo [INFO] Launching Application...
    start "" "comfy-gallery-2.exe"
) else (
    echo [WARN] Executable not found. Falling back to Development Mode.
    echo [INFO] Ensuring Node dependencies...
    if not exist "node_modules" (
        echo [INFO] Installing dependencies...
        call npm install
    )
    echo [INFO] Starting Development Server...
    call npm run dev
)

exit