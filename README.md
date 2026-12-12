# ComfyGallery 2

A local-first gallery for browsing ComfyUI images, videos, and workflow metadata.

## Requirements
- Node.js 22.12 or newer and npm
- For Windows desktop builds: Rust stable, Microsoft C++ Build Tools, and WebView2 Runtime

## Browser development
```powershell
npm install
npm run dev
```
Vite binds to `127.0.0.1:3000` by default.

## Web build
```powershell
npm install
npm run typecheck
npm run build
npm run preview
```

## Native desktop app (Tauri 2)
Install the Tauri prerequisites for your operating system, then run `npm install` and `npm run tauri dev`. Build a release bundle with `npm run tauri build`.

The native Rust crate lives in `src-tauri`. Its PNG reader streams chunks from disk and supports ComfyUI `prompt` and `workflow` JSON in PNG `tEXt`, `zTXt`, and `iTXt` chunks. The browser import flow remains available; wiring native folder indexing and native metadata reads into the desktop import UI is a follow-up step.

## Privacy
No Gemini API key is injected into the browser bundle. Never put private credentials in `VITE_*` variables because Vite exposes those values to client code. Cloud AI features should use a secured server-side service.

## Validation
```powershell
npm run typecheck
npm run build
cargo check --manifest-path src-tauri/Cargo.toml
```
