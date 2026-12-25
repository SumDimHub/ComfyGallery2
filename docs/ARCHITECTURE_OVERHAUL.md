# ComfyGallery 2 — Desktop Architecture Overhaul

**Status:** Proposed implementation direction  
**Scope:** Windows desktop application only. The iOS companion remains deferred until the desktop product is complete.  
**Product boundary:** ComfyUI-generated images, videos, prompts, and workflows—not a general-purpose media manager.

## Executive decision

Make ComfyGallery a fast, native-feeling ComfyUI media workspace by strengthening the existing Rust/Tauri foundation in measured stages. Do not combine a framework rewrite, a storage redesign, and a media-engine rewrite into one risky migration.

The current released backend is intentionally small: the Rust entry point currently exposes orderly shutdown, while most gallery behavior lives in the React/TypeScript application. The largest architectural opportunity is to move performance-sensitive, security-sensitive, and Windows-specific work behind a small, testable Rust service boundary while keeping the current interface working until a replacement proves itself.

## Decisions from the technology review

| Technology | Decision | Reason |
| --- | --- | --- |
| Rust | **Core native engine** | Existing Tauri foundation; suitable for bounded concurrency, process lifecycle, filesystem boundaries, metadata pipelines, and reusable native services. |
| React + TypeScript | **Keep for the current desktop UI** | Already implemented; refine it rather than paying for a second UI framework before the product phases are complete. |
| Node.js + Vite | **Keep as build tooling** | Development/build pipeline only; not a production media or filesystem service. |
| FFmpeg / FFprobe | **Optional media engine** | Invoke discovered binaries directly with argument arrays; capability-detect the installed build. Never silently download or install them. |
| C / C++ | **Do not rewrite the app in it** | FFmpeg already provides the specialized native media implementation. Add a separate C++ component only if a repeatable benchmark proves a capability or performance gap that Rust bindings/process integration cannot meet. |
| SQLite | **Do not add to the default architecture** | A persistent database conflicts with the current requirement to avoid intentional database/cache/thumbnail writes. Revisit only if the user explicitly approves a disk-backed catalog and its lifecycle. |
| Go | **No current role** | Would introduce a second backend/service language where Rust already fits the product boundary. |
| Python | **Development and benchmarking only** | Useful for fixture generation, test automation, and performance analysis; avoid a Python runtime dependency in the installed app. |
| Next.js | **Do not use** | Server rendering and hosted web-app features do not solve the local Windows desktop problem. |
| Vue | **Do not add alongside React** | A second frontend framework adds complexity without a demonstrated benefit. |
| WinUI 3 | **Benchmark as a Windows-native alternative in Phase 7** | Do not rewrite now. Compare a narrowly scoped native shell against Tauri only if it answers concrete Windows integration or UX questions; include deployment/runtime size in the comparison. |
| GPUI | **Keep as an isolated Phase 7 candidate** | It may improve native desktop feel and resource use, but must prove real Windows runtime stability, feature parity, accessibility, packaging, and repeatable performance before replacing Tauri. |
| Flutter | **Do not adopt for the current Windows desktop** | Its cross-platform UI strengths are less important than the Windows-first product direction and a later separate SwiftUI companion. Consider only a small feasibility comparison if shared UI becomes a real requirement; do not add a second production UI stack. |

## Target architecture

### 1. Desktop presentation layer

Keep React/TypeScript in the current Tauri app through Phases 1–6. Treat the UI as a presentation layer, not the authority for filesystem access or long-running media jobs.

- Preserve the Library / gallery / Inspector workspace.
- Use a coherent desktop interaction model: keyboard-first navigation, multi-select, contextual actions, predictable focus, resizable panels, and a dedicated viewer.
- Keep visual effects restrained and honor reduced-motion settings.
- Make loading, empty, unsupported-format, cancellation, and failure states first-class.
- Avoid adding UI dependencies unless they solve a measured problem.

### 2. Rust application services

Grow the Rust backend by capability, not by creating a generic plugin framework.

Proposed service boundaries:

- **Media discovery:** optional FFmpeg/FFprobe detection, explicit configured paths, version/capability probing, and safe process lifecycle.
- **Media jobs:** bounded concurrency, progress events, cancellation, timeouts, output validation, and cleanup.
- **Metadata:** bounded parsing of supported ComfyUI formats, with parser fixtures and format-specific limits.
- **Filesystem boundary:** explicit user-selected roots, canonical/handle-based validation, no arbitrary client paths, and safe file operations only when separately approved.
- **App lifecycle:** orderly shutdown and cancellation of all owned tasks and child processes.

Tauri commands should remain thin adapters. Core service modules should be testable without launching a WebView or Tauri runtime.

### 3. Media pipeline

Separate the pipeline into discovery, lightweight metadata, thumbnail decode, and full-resolution viewing.

- Scan only user-selected folders and only after explicit user action.
- Use true gallery virtualization; do not mistake CSS `content-visibility` for DOM virtualization.
- Load only visible and near-visible items.
- Use a bounded queue and strict decode concurrency.
- Keep generated thumbnails and temporary preview resources in memory only.
- Prefer the platform's efficient image/video decode paths where they are reliable.
- Benchmark WebP versus AVIF; use AVIF only if it wins on actual end-to-end responsiveness and resource use.
- Never decode full videos for off-screen cards.
- Release object URLs, decoded bitmaps, canvas resources, and video elements deterministically.
- Keep full-resolution media loading separate from gallery thumbnails.

### 4. Video tools

Use optional FFmpeg for operations that genuinely need media processing.

- Prefer stream-copy for compatible trims and joins.
- Offer frame-accurate re-encoding only when requested.
- Detect actual installed NVENC, NVDEC, and CUDA-filter support at runtime; GPU presence alone is not proof of FFmpeg support.
- Use NVENC/NVDEC only when the selected operation benefits. CPU fallback must remain complete.
- Do not use Tensor Cores for ordinary trim, stitch, or encode work.
- Keep all jobs local, bounded, cancellable, and explicit about output destinations.
- Never modify source media.

### 5. Catalog and persistence

The default product remains session-first and avoids intentional background writes.

- Do not introduce SQLite, a persistent index, thumbnail cache, or generated preview files as part of this overhaul.
- Keep ephemeral search indexes and metadata caches bounded in memory.
- If a future disk-backed catalog is proposed, it must be a separate opt-in design with explicit location, schema/versioning, rebuild, backup, deletion, privacy, and SSD-write behavior. It requires user approval before implementation.

### 6. Security and privacy

The current desktop remains local-only by default. No mobile/network listener is part of this desktop overhaul.

Establish safe defaults and narrow native permissions during desktop development. Reserve the full threat-model-driven security-hardening review for Phase 9 near release: dependency and permission audits, path/reparse-point handling, malformed media and metadata limits, resource-exhaustion protections, process invocation, cleanup, and regression testing. Do not represent a security review as complete until those checks have actually been performed. Mobile/network implementation remains deferred until Phase 10.

## Highest-impact implementation order

This follows the existing project roadmap; it does not skip ahead to mobile or replace the desktop prematurely.

1. **Stabilize current Phase 3 work.** Resolve failing automated tests, validate the storyboard implementation, review native media-tool discovery, and consolidate duplicate or stale branches.
2. **Build the real thumbnail and virtualization pipeline (Phase 4).** This is the highest-impact everyday improvement for large libraries: true virtualization, bounded decoding, in-memory thumbnail generation, deterministic cleanup, and measurable 1k/10k/50k workloads.
3. **Complete ComfyUI media workflows.** Add reliable workflow export/opening, generation-family relationships only where metadata proves them, and optional FFmpeg trim/stitch tools with CPU/NVIDIA capability detection.
4. **Complete desktop security and privacy foundations (Phase 5).** Review native privileges and filesystem boundaries. Mobile service/client implementation remains deferred until the desktop product is complete.
5. **Redesign the desktop workspace (Phase 6).** Refine the Library, viewer, Inspector, settings, keyboard workflows, and visual styles as one consistent design system.
6. **Evaluate desktop UI alternatives (Phase 7).** Benchmark the current Tauri baseline against the isolated GPUI candidate; use small, question-driven WinUI 3 and Flutter feasibility prototypes only if they add useful evidence. No candidate replaces the production app at this stage.
7. **Complete production validation (Phase 8).** Verify feature parity, Windows compatibility, packaging, installer size, resource use, and large-library behavior before deciding whether any UI replacement is justified.
8. **Run dedicated release security hardening (Phase 9).** Complete threat-model-driven security, dependency, permission, filesystem, media-parser, process, and resource-exhaustion reviews with regression testing. Do not claim completion before evidence exists.
9. **Build the optional iPhone companion (Phase 10).** Start substantive SwiftUI, Safari, and separately opted-in Files integration only after the Windows desktop product has passed its release gates.

## Installed size and dependency budget

Keep the installed application compact. Size is a product requirement alongside runtime performance.

- Track the compressed installer size and installed footprint for every release; record changes against the previous release.
- Set an initial release target of **under 150 MB for the installer**, excluding optional user-installed media tools. Treat this as a target to validate against real Windows release builds, not a reason to remove essential functionality.
- Keep FFmpeg/FFprobe optional and discover user-provided installations. Do not bundle full FFmpeg builds, CUDA runtimes, model files, or codec packs by default.
- Avoid shipping multiple UI frameworks, duplicate media libraries, general-purpose plugin systems, or large dependencies for one small feature.
- Prefer platform capabilities and existing Rust crates where they avoid shipping another runtime.
- Use release builds with appropriate stripping, dead-code elimination, asset compression, and dependency feature minimization.
- Inspect dependency trees and binary-size changes when adding crates or npm packages. Require a clear user-facing benefit for material increases.
- Keep optional components modular and installable separately only when the user chooses them; do not silently download components.
- Report both installer size and installed footprint so compression does not hide excessive disk usage.

A feature is not automatically worth its size: evaluate its installed-size impact together with startup, idle CPU, peak RAM/VRAM, disk I/O, and real-world responsiveness.

## Benchmark gates

Every performance claim must use the same fixture set and machine, at least three runs, and median results. Test 1k, 10k, and 50k entries where feasible.

Record:

- Cold startup to first usable gallery.
- Time to first visible thumbnails.
- Scroll/input responsiveness and dropped frames.
- Idle and peak private memory / working set.
- CPU while idle, scanning, and scrolling.
- GPU/VRAM use during preview and video playback.
- Disk writes attributable to the application.
- Number of simultaneously decoded images and active video elements.
- Cleanup after closing a folder, viewer, job, and application.

A candidate is not a win if it improves one metric by causing a material regression in another. The RTX 5080 / Ryzen 7 9800X3D / 32 GB machine is a performance reference, not a minimum requirement.

## Explicit non-goals

- No cloud gallery, telemetry, account system, or remote processing.
- No always-on AI, background video analysis, or continuous folder watcher by default.
- No arbitrary filesystem API or silently enabled network listener.
- No mobile companion implementation before desktop completion.
- No framework migration based on hype or a single synthetic benchmark.
- No persistent thumbnail/database cache without a separately approved storage decision.

## Definition of success

ComfyGallery should open quickly, browse large ComfyUI output folders smoothly, show useful previews without loading every original into memory, expose reliable generation/workflow context, provide useful local video tools, remain quiet when idle, and behave like a polished Windows desktop application. It should do this without creating an unnecessary runtime stack or sacrificing the existing working application during the transition.
