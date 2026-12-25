<p align="center">
  <img src="public/comfygallery-mark.svg" width="104" height="104" alt="ComfyGallery logo">
</p>

<h1 align="center">ComfyGallery 2</h1>

<p align="center">
  A local-first Windows desktop gallery for ComfyUI images, videos, and workflow metadata.
</p>

<p align="center">
  <strong>Browse your generations. Inspect the workflow behind them. Keep your files local.</strong>
</p>

<p align="center">
  <a href="https://github.com/SumDimHub/ComfyGallery2/releases/latest">Download for Windows</a>
  ·
  <a href="https://sumdimhub.github.io/ComfyGallery2/">Project website</a>
  ·
  <a href="https://sumdimhub.github.io/ComfyGallery2/roadmap/">Roadmap</a>
  ·
  <a href="ROADMAP.md">Roadmap source</a>
  ·
  <a href="https://github.com/SumDimHub/ComfyGallery2/issues">Report an issue</a>
  ·
  <a href="SECURITY.md">Security notes</a>
</p>

---

## Overview

ComfyGallery 2 brings your ComfyUI output folders into one desktop workspace. Browse generated images and videos, inspect supported embedded ComfyUI metadata, and organize your media without relying on a hosted gallery or cloud account.

The application is built with **Tauri, React, and TypeScript**. It is designed for local use on Windows.

## Features

### Browse and organize
- Browse supported image and video files from folders.
- Switch between gallery layouts and list-style browsing.
- Search and filter your media.
- Organize the current session with favorites and playlists.
- Open previews and inspect selected media.

### Inspect ComfyUI metadata
- Read supported prompt and workflow metadata embedded in PNG files.
- Inspect metadata alongside the selected image.
- Re-index image metadata when you want to refresh the information shown by the gallery.

### Customize your workspace
- Choose from available themes, including dark, light, minimal, and OLED-oriented styles.
- Adjust layout and preview behavior.
- Use the advanced filter panel to narrow results.

### Export and manage previews
- Export selected content in an archive.
- Refresh generated media preview URLs when needed.
- Reduce unnecessary off-screen media work in memory-saver mode.

## Download and install

**Latest published Windows release: [v0.2.8](https://github.com/SumDimHub/ComfyGallery2/releases/tag/v0.2.8).**

The easiest option for most users is the **.exe setup installer**. The MSI is also available on the release page.

1. Open the [latest release](https://github.com/SumDimHub/ComfyGallery2/releases/latest).
2. Download the Windows .exe setup installer.
3. Run it and follow the Windows setup prompts.
4. Launch ComfyGallery 2 from the Start menu.

You do not need Node.js, Rust, Git, or a terminal to use the installed application.

You can also use the repository's [installer helper](Install-ComfyGallery.bat), which downloads the published MSI and checks its size and SHA-256 digest against GitHub release metadata before starting Windows Installer. See the [installation and update guide](docs/INSTALLATION.md) for details.

### Release status

The published **v0.2.8 installer** predates the latest changes merged into the **main** branch. The current source includes additional gallery scrolling, inspector, filter accessibility, theme, and media-memory improvements. Those changes will reach the installed app in a subsequent Windows release; they should not be assumed to be present in the v0.2.8 installer.

## Privacy and security

ComfyGallery is designed around local-first use:

- No account or cloud AI credentials are required.
- The application does not include analytics or crash-reporting SDKs.
- Preferences are held in memory for the current session and reset when the app closes.
- Imported gallery content is not saved as an app-managed media library.
- The Tauri app currently grants only its core default capability; it does not configure filesystem, shell, or arbitrary-process plugin permissions.

**Important limitations:**

- A password-protected app lock is not currently implemented. Do not treat ComfyGallery as a secure vault or as a boundary against someone who can access your Windows account.
- Image and video decoding is handled by the platform WebView2 runtime. File-extension checks and bounded metadata parsing improve robustness, but they are not a guarantee that every media file is safe.
- The installer helper's SHA-256 comparison checks download integrity against GitHub's release metadata; it is not an Authenticode publisher signature.
- Windows and WebView2 may create their own caches, logs, or runtime data outside the application's control.

See [SECURITY.md](SECURITY.md) for the scope and limitations of the project's security review, and [the media-import test plan](docs/media-security-testing.md) for automated and manual testing notes.

## Development

### Requirements

- Windows 10 or 11
- Node.js 22.12 or newer
- npm
- Rust stable
- Microsoft C++ Build Tools
- WebView2 Runtime

### Set up

Clone the repository, open a terminal in the project directory, and install dependencies:

~~~powershell
npm install
~~~

### Run locally

Start the web development server:

~~~powershell
npm run dev
~~~

Run the Tauri desktop application:

~~~powershell
npm run tauri dev
~~~

### Validate and build

Run the project's checks:

~~~powershell
npm run typecheck
npm run test:security
npm run privacy:check
npm run build
~~~

Build the Windows desktop installers:

~~~powershell
npm run tauri build
~~~

## Project status

ComfyGallery 2 is actively evolving. The **main** branch may contain improvements that have not yet been included in a published Windows installer. Check the [Releases page](https://github.com/SumDimHub/ComfyGallery2/releases) for the latest packaged build.

A separate native-GUI experiment may be evaluated independently. It is not part of the current production application and should not be considered a replacement or a supported release.

## Contributing

Bug reports, feature requests, and suggestions are welcome through [GitHub Issues](https://github.com/SumDimHub/ComfyGallery2/issues).

When reporting a bug, include:
- Your Windows version and ComfyGallery version.
- The steps needed to reproduce the issue.
- Any relevant error message or log.

Please remove private prompts, personal file paths, and sensitive media before sharing diagnostic information.

---

<p align="center">
  <a href="https://github.com/SumDimHub/ComfyGallery2/releases">Releases</a>
  ·
  <a href="https://github.com/SumDimHub/ComfyGallery2/issues">Issues</a>
  ·
  <a href="https://github.com/SumDimHub/ComfyGallery2">Source code</a>
</p>
