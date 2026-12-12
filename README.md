<div align="center">

<img src="assets/comfygallery-hero.svg" alt="ComfyGallery 2 — a modern local media gallery" width="100%" />

# ComfyGallery 2

### Your ComfyUI library. Beautifully organized.

A fast, local-first desktop gallery for browsing images, videos, and embedded ComfyUI workflows — without accounts, cloud uploads, or a complicated setup.

[**Download for Windows**](https://github.com/DimmSum88/ComfyGallery2/releases/latest) · [Installation guide](docs/INSTALLATION.md) · [Report a bug](https://github.com/DimmSum88/ComfyGallery2/issues)

![Windows](https://img.shields.io/badge/Windows-10%2F11-0078D4?logo=windows)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react)
![Rust](https://img.shields.io/badge/Rust-Tauri%202-DEA584?logo=rust)
![License](https://img.shields.io/badge/License-MIT-green)

</div>

---

## What it does

- **Browse your generations** — grid and list views for images, videos, and workflow JSON.
- **Keep your workflow metadata** — inspect prompts and embedded workflow data from PNG files.
- **Find things quickly** — search, filter, sort, favorite, and organize with folders and playlists.
- **Compare and create** — compare images, stitch image grids, create videos, and archive selections.
- **Stay in control** — your files stay on your computer; the app does not upload your gallery.

## Install on Windows

**The easiest way:** open [Latest Releases](https://github.com/DimmSum88/ComfyGallery2/releases/latest), download the installer ending in .msi, double-click it, and follow the installer.

No Node.js, Rust, command prompt, or developer setup is needed to use the installed app.

### Update

Download the newest .msi from [Latest Releases](https://github.com/DimmSum88/ComfyGallery2/releases/latest) and run it. The installer updates the existing installation.

Prefer a one-click helper? Download Update-ComfyGallery.bat from the repository and double-click it. It fetches the latest published Windows installer and starts it for you.

> Only download installers from this repository's official Releases page.

## Getting started

1. Open ComfyGallery 2.
2. Choose **Import Files** or **Import Folder**.
3. Select the folder where your ComfyUI outputs are saved.
4. Search, filter, inspect metadata, and enjoy your gallery.

The app reads files you explicitly import. It does not modify your original images unless you choose an operation that exports or deletes files.

## For developers

Requirements: Node.js 22.12+, npm, and (for native desktop builds) Rust stable plus the Windows C++ build tools and WebView2 Runtime.

```powershell
npm install
npm run typecheck
npm run build
npm run tauri dev
npm run tauri build
```

See [the installation and update guide](docs/INSTALLATION.md) for end-user instructions and release details.

## Privacy

ComfyGallery is designed to work locally. There is no sign-in, no password gate, and no built-in cloud AI integration. Imported media remains on your device.

## Support

- [Bug reports](https://github.com/DimmSum88/ComfyGallery2/issues/new?template=bug_report.yml)
- [Feature requests](https://github.com/DimmSum88/ComfyGallery2/issues/new?template=feature_request.yml)
- [All releases](https://github.com/DimmSum88/ComfyGallery2/releases)
