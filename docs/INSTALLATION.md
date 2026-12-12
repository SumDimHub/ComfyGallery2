# Install and update ComfyGallery 2

## Before the first release

The Windows installer is not available until a versioned build is published. Check the [Releases page](https://github.com/SumDimHub/ComfyGallery2/releases) for the latest published installer.

## Install

1. Open the [latest release](https://github.com/SumDimHub/ComfyGallery2/releases/latest).
2. Download the Windows installer ending in `.msi`.
3. Double-click the downloaded installer.
4. Follow the Windows setup prompts and launch ComfyGallery 2 from the Start menu.

You do not need Node.js, Rust, Git, or a terminal to use the installed application.

You can also download [Install-ComfyGallery.bat](../Install-ComfyGallery.bat) from the repository and double-click it. It downloads the latest published MSI and starts Windows Installer. It requires an internet connection.

## Update an existing installation

Download the latest MSI from the [Releases page](https://github.com/SumDimHub/ComfyGallery2/releases/latest) and run it. Windows Installer updates the existing installation.

Alternatively, download [Update-ComfyGallery.bat](../Update-ComfyGallery.bat) and double-click it. The helper downloads the latest MSI from this repository and opens the standard Windows installer. It requires an internet connection and may show the normal Windows administrator prompt.

Only use installer helpers obtained from this official repository.

## Developer setup

Requirements: Windows, Node.js 22.12+, npm, Rust stable, Microsoft C++ Build Tools, and WebView2 Runtime.

```powershell
npm install
npm run typecheck
npm run build
npm run tauri dev
npm run tauri build
```

The Windows build produces MSI and NSIS installers under `src-tauri/target/release/bundle`.
