# GPUI gallery prototype

This is an isolated, disposable native-UI experiment. It is not part of the ComfyGallery release and has no access to user files.

## Run on Windows

Prerequisites:
- Stable Rust (MSVC toolchain)
- Visual Studio Build Tools with **Desktop development with C++**
- A Windows 10/11 SDK

From this directory:

```powershell
cargo run --release
```

The first build downloads and compiles GPUI and its dependencies and can take a while.

## What this first slice tests

- A native GPUI window using Win32 / Direct3D 11 / DirectWrite.
- A three-panel gallery layout.
- A scrollable grid with 120 synthetic tiles.
- All / Images / Videos filtering.
- Selection and a simple inspector.
- No filesystem access, media decoding, network access, or destructive actions.

This is intentionally a UI-only baseline. It is not yet a representative full gallery benchmark: real thumbnail decoding, virtualized rendering, file scanning, and memory instrumentation are later milestones.

## Framework references

- GPUI installation: https://gpui.rs/docs/installation/
- GPUI Windows requirements: https://gpui.rs/docs/platforms/windows/
- GPUI examples: https://gpui.rs/docs/examples/
