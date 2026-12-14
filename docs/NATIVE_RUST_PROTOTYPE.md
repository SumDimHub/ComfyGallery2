# Native Rust Gallery Prototype: Architecture Evaluation

Status: exploratory; no production migration is approved.

## Objective

Evaluate whether a fully native Rust desktop UI can improve ComfyGallery's startup time, idle memory use, large-gallery scrolling, and media-preview responsiveness on Windows without losing its local-first behavior or existing workflows.

The current Tauri + React application remains the supported product while this experiment runs. The prototype must live separately and must not change the current release pipeline or application behavior.

## Candidate UI frameworks

| Framework | Why evaluate it | Main risk to verify |
| --- | --- | --- |
| GPUI | GPU-accelerated native UI, Windows support, explicit state model, and virtualized list primitives. It is closest to the architecture behind Discord's announced Project Phoenix. | Pre-1.0 API and ecosystem churn; confirm Windows packaging, accessibility, image/video integration, and maintenance path. |
| Slint | Native compiled UI, declarative design, Windows support, and a deliberately small runtime. | GPLv3 or commercial/royalty-free licensing choices; confirm the license that fits distribution and evaluate gallery-specific virtualization/customization. |
| Iced | Cross-platform Rust UI with scrollables, custom widgets, async actions, and both GPU and software renderers. | Verify large virtualized image grids, media integration, and actual Windows resource use. |

Do not select a framework based on vendor performance claims or Discord's choice alone. Benchmark the same workload on the same machine.

## Prototype scope

Build a disposable Windows desktop gallery that can:

1. Open a user-selected test folder (read-only for the first prototype).
2. Display image and video file entries using generated thumbnails.
3. Scroll a virtualized grid without decoding every full-size image.
4. Search/filter by filename and media type.
5. Select an item and show a metadata/details inspector.
6. Open one image in a basic full-screen viewer.
7. Show loading, empty, unsupported-file, and error states.

Use synthetic fixture files first. Do not point the prototype at a user's real ComfyUI output folder until the import path is reviewed.

## Performance and correctness test plan

Compare the prototype with the current released ComfyGallery build on the same Windows machine and the same fixture set.

Test gallery sizes: 1,000, 10,000, and 50,000 entries where feasible. Keep image dimensions, thumbnail dimensions, and video counts consistent between runs.

Record:

- Cold startup time to a usable window.
- Idle private bytes and working set after settling.
- Peak private bytes while loading and scrolling.
- CPU use while idle and during rapid scrolling.
- Scroll smoothness and input latency.
- Time to first visible thumbnails and time to populate the first screen.
- Number of simultaneously decoded images and active video preview elements.
- Crashes, UI hangs, missing items, and incorrect metadata.

Run each measurement at least three times and compare medians. Record Windows build, app commit, framework version, Rust toolchain, GPU driver, and test-set characteristics. Avoid claiming a performance win from a single run.

## Architecture principles

- Keep file discovery, metadata parsing, thumbnail decoding, and UI rendering asynchronous and bounded.
- Virtualize the grid; never create a UI element or decoded bitmap for every file at once.
- Generate thumbnails on demand with a bounded worker queue and a bounded cache.
- Do not read entire original media files into RAM just to display the grid.
- Treat extensions and MIME hints as untrusted; validate file signatures and impose size/dimension/decompression limits.
- Keep the first prototype read-only. Add destructive file operations only after explicit confirmation flows and path-safety tests exist.
- Do not add a frontend-only password prompt. Any future app lock needs a documented threat model and OS-backed credential handling.
- Preserve local-only operation and avoid telemetry or background network access.

## Decision gate

Proceed with a production migration only if the prototype:

1. Builds and runs reliably on supported Windows systems.
2. Passes the same media safety and regression tests as the current app.
3. Demonstrates repeatable improvements in at least one important target (startup, memory, or large-gallery responsiveness) without material regressions in the others.
4. Can support required accessibility, keyboard navigation, theming, image/video playback, and packaging.
5. Has a maintainable framework and licensing path.

If no native UI candidate clearly wins, retain the current UI and move only proven performance-sensitive work into Rust. This is an experiment, not a commitment to rewrite.
