# Install and update ComfyGallery 2

## Recommended: Windows installer

1. Open the [latest release](https://github.com/DimmSum88/ComfyGallery2/releases/latest).
2. Download the installer ending in .msi.
3. Double-click the downloaded installer.
4. Follow the Windows setup prompts and launch ComfyGallery 2 from the Start menu.

You do not need Node.js, Rust, Git, or a terminal to use the installed application.

## Update an existing installation

Download the latest .msi from the same Releases page and run it. Windows Installer updates the existing installation.

You can also download Update-ComfyGallery.bat from the repository and double-click it. The helper downloads the latest MSI from this repository and opens the standard Windows installer. It requires an internet connection and may show the normal Windows administrator prompt.

## First release availability

Installers appear on the Releases page after a version tag is published and the Windows release workflow finishes successfully.

## Developer setup

Requirements: Node.js 22.12+, npm, Rust stable, Windows C++ Build Tools, and WebView2 Runtime.

```powershell
npm install
npm run typecheck
npm run build
npm run tauri dev
npm run tauri build
```

The Windows build produces MSI and NSIS installers under src-tauri/target/release/bundle.
