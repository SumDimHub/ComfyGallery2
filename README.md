<p align="center">
  <img src="public/comfygallery-mark.svg" width="112" height="112" alt="ComfyGallery logo">
</p>

<h1 align="center">ComfyGallery 2</h1>

<p align="center">
  A local-first Windows desktop gallery for exploring ComfyUI images, videos, and workflow metadata.
</p>

<p align="center">
  <strong>Browse your generations. Inspect the workflow behind them. Keep your files local.</strong>
</p>

---

## What it does

ComfyGallery brings your ComfyUI output folders into one focused gallery. Browse visual generations and inspect the prompt and workflow information stored in supported image files—without needing a cloud account or a hosted gallery service.

### Features

- **Image and video gallery** — browse supported images and videos from your folders.
- **ComfyUI metadata** — inspect embedded prompt and workflow metadata in PNG files.
- **Find things faster** — search, filter, and organize content with favorites, playlists, and collections.
- **Compare and preview** — view media, compare images, and customize layouts and thumbnails.
- **Export** — package selected content into archives.
- **Personalize the workspace** — adjust themes, layouts, and playback behavior.

## Download

**No installer release has been published yet.** When a Windows build is ready, it will appear on the [Releases page](https://github.com/SumDimHub/ComfyGallery2/releases).

After the first installer is published, you can download the MSI directly from Releases or use the [Windows installer helper](Install-ComfyGallery.bat). The helper downloads the latest published MSI and launches the standard Windows Installer. See the [installation and update guide](docs/INSTALLATION.md) for details.

The project currently provides its source code and development instructions below. Please don't treat an unreleased build as a stable release.

## Privacy and local-first design

ComfyGallery is designed to work locally:

- No account or cloud AI credentials are required.
- The application does not include analytics or crash-reporting SDKs.
- Preferences are held in memory for the current session and reset when the app closes.
- Imported gallery content is not saved as an app-managed media library.

**A note about Windows:** the app cannot guarantee that Windows or the WebView2 runtime never writes caches, logs, or other runtime data. Those operating-system and runtime behaviors are outside the application's control.

## Getting started (development)

### Requirements

- Windows
- Node.js 22.12 or newer
- npm
- Rust stable
- Microsoft C++ Build Tools
- WebView2 Runtime

### Run the app

Install dependencies:

```powershell
npm install
```

Run the web development build:

```powershell
npm run dev
```

Run the Tauri desktop app:

```powershell
npm run tauri dev
```

### Validate and build

```powershell
npm run typecheck
npm run build
npm run privacy:check
npm run tauri build
```

## Project status

ComfyGallery 2 is under active development. Features, packaging, and documentation may change as the project evolves.

## Contributing

Bug reports and suggestions are welcome through [GitHub Issues](https://github.com/SumDimHub/ComfyGallery2/issues). Before opening an issue, please include your Windows version, app version or commit, steps to reproduce, and relevant logs—while removing any private prompts or personal file paths.

---

<p align="center">
  <a href="https://github.com/SumDimHub/ComfyGallery2/releases">Releases</a>
  ·
  <a href="https://github.com/SumDimHub/ComfyGallery2/issues">Issues</a>
  ·
  <a href="https://github.com/SumDimHub/ComfyGallery2">Source code</a>
</p>
