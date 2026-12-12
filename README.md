# ComfyGallery 2

<p align="center">
  <img src="public/comfygallery-mark.svg" width="96" height="96" alt="ComfyGallery 2 logo">
</p>

A fast, local-first desktop gallery for ComfyUI images, videos, and workflow metadata.

## Highlights
- Browse images, videos, and workflow JSON in one place.
- Inspect ComfyUI prompt and workflow metadata embedded in PNG files.
- Organize folders, favorites, playlists, and collections.
- Compare images, preview media, filter, search, and export archives.
- Customize themes, layouts, thumbnails, and playback behavior.
- Session-only preferences and imports: the application does not save gallery content or settings to browser local storage.

## Windows desktop
Use the private repository's **Releases** page to download the latest installer. Choose the MSI for a standard Windows installation. To update from Windows, run `Update-ComfyGallery.bat`. If GitHub CLI (`gh`) is installed and authenticated, it downloads and launches the latest MSI; otherwise it opens the private Releases page in your browser.

If no release is listed yet, the installer package has not been published. The release workflow builds MSI and NSIS installers when a version tag is pushed.

## Development
Requirements: Node.js 22.12+, npm, Rust stable, Microsoft C++ Build Tools, and WebView2 Runtime.

```powershell
npm install
npm run typecheck
npm run build
npm run tauri build
```

## Storage and performance
ComfyGallery keeps imported files in memory for the current session and reads source files directly. It does not create a local media library or write thumbnails/previews to disk. WebView2 and Windows may still maintain their own runtime caches and logs outside the application's control. Preferences reset when the app closes.

## Privacy
ComfyGallery is designed to work locally. It does not require an account or cloud AI credentials.
