---
layout: default
title: Roadmap
permalink: /roadmap/
---

# ComfyGallery 2 Roadmap

**Product direction:** Windows-first desktop application with an optional native iPhone companion later.  
**Primary goal:** Balance performance, useful features, reliability, installation size, and visual quality.  
**Product focus:** A local-first gallery and viewer for ComfyUI-generated images, videos, prompts, and workflows—not a generic media manager.  
**Last status review:** 2026-12-25

This roadmap describes intended work, not a promise that every item is already implemented. Phase status reflects the repository and linked pull requests at the date above. A feature is not complete merely because a draft PR or design document exists.

## Guiding engineering decisions

- **Windows desktop first.** Finish, validate, package, and stabilize the main Windows application before substantive iPhone companion implementation.
- **Keep the current production app working.** Continue with Tauri + React/TypeScript while strengthening a reusable Rust core. Do not rewrite the application based on framework popularity.
- **One Rust core, separate interfaces where appropriate.** Keep filesystem, metadata, media jobs, lifecycle, and security logic behind testable service boundaries. A future iPhone app is expected to use native SwiftUI rather than forcing the Windows UI framework onto iOS.
- **Optimize the whole experience.** Measure startup, scrolling, thumbnail latency, CPU, GPU/VRAM, RAM, disk writes, reliability, and package size together.
- **Keep the footprint reasonable.** Initial Windows installer target: under 150 MB, excluding optional user-installed media tools. This is a target, not a hard ceiling that justifies cutting valuable functionality. Track compressed installer size and installed footprint for every release.
- **Avoid unnecessary bundled components.** Do not bundle FFmpeg, CUDA runtimes, models, codec packs, duplicate UI frameworks, or another general-purpose runtime by default. Discover optional user-installed FFmpeg/FFprobe.
- **Local-first by default.** No telemetry, cloud processing, always-on AI, background video analysis, or silently enabled network listener.
- **No intentional thumbnail/cache/temp-file writes.** Keep preview caches bounded and memory-only. Do not add SQLite or a persistent catalog without a separately approved storage decision.
- **Evidence before replacement.** Frameworks must compete on the same real workloads and pass feature, accessibility, packaging, and Windows validation gates.

## Current project status

| Area | Status | Verified position |
|---|---|---|
| Phase 1 — existing feature gaps | **Substantially complete** | PR #19 merged, as recorded in the project tracking issue. |
| Phase 2 — interaction and metadata | **Core complete** | PRs #21 and #22 merged. Additional polish remains subject to issue review. |
| Phase 3 — ComfyUI media workflows | **In progress; automated CI passing** | Draft PR #28 (on-demand storyboards) and draft PR #29 (optional FFmpeg/FFprobe discovery) are open, not merged. PR #28's latest storyboard cancellation changes pass web and Rust CI. Issue #32 tracks future optional video editing and NVIDIA capability support. Windows/WebView2 media testing remains outstanding. |
| Phase 4 — large-library performance | **In progress; automated CI passing** | Draft PR #42 adds measured grid/list virtualization. The scroll-origin offset correction at `071cbca` passed both web and Rust CI workflows. A follow-up lifecycle fix now measures the offset after the DOM mounts (commit `3806b9c`, including regression coverage); fresh CI is pending. Windows interaction and 1k/10k/50k library benchmarks are still required. It remains unmerged; Windows interaction and 1k/10k/50k library benchmarks are still required. Issue #35 tracks the separate memory-only thumbnail pipeline. |
| Phase 5 — desktop security/privacy foundations | **Planned / design underway** | PR #39 contains proposed mobile-access security contracts only. It does not implement a listener, pairing, API, or file operations. Actual mobile implementation is deferred. |
| Phase 6 — desktop UI/UX redesign | **Planned** | Begins after Phases 1–5. |
| Phase 7 — UI technology evaluation | **Planned** | Compare Tauri with isolated native candidates; no replacement is preselected. |
| Phase 8 — production validation | **Planned** | Release and replacement gates; requires real Windows validation and measurements. |
| Phase 9 — dedicated security hardening | **Planned near release** | Threat-model-driven review and regression testing. Not yet complete. |
| Phase 10 — optional iPhone companion | **Deferred; scaffold only** | Draft PR #38 adds a native SwiftUI project foundation and passes iOS simulator CI, but does not implement pairing, browsing, transfers, Safari access, or Files integration. Substantive companion development remains deferred until desktop release gates pass. |

## Phase 1 — Close existing feature gaps

**Status: substantially complete.**

- Correct comparison behavior and expose supported slider and side-by-side choices.
- Remove or correct UI that implies unavailable persistence or remote networking.
- Ensure optimization controls accurately describe the behavior they control.
- Add regression tests for repaired behavior.

PR #19 is merged. Do not recreate completed work; address only verified regressions or remaining gaps.

## Phase 2 — Interaction and ComfyUI metadata

**Status: core work merged.**

- Command palette and interaction improvements (PR #21).
- Supported ComfyUI prompt/workflow metadata parsing and copy tools (PR #22).
- Support the verified classic and modular workflow structures, including nested subgraphs, within documented parser limits.
- Continue improving keyboard navigation, shortcut discoverability, and unsupported-format feedback.
- Keep expensive metadata extraction bounded or on-demand.
- Do not represent experimental JSON export as a shipped feature unless separately verified in the release.

## Phase 3 — ComfyUI media workflows

**Status: in progress.**

### Active work
- **PR #28 — Video storyboards:** on-demand representative frame extraction and PNG contact sheet export. Keep extraction explicit, local, bounded, and cleaned up. Validate representative ComfyUI MP4/WebM files in Windows/WebView2.
- **PR #29 — Native media-tool discovery:** detect optional user-installed FFmpeg/FFprobe without downloading, installing, or bundling them. Validate process invocation and lifecycle.

Both PRs are open drafts and are not merged. PR #28's latest changes pass the web and Rust CI workflows; Windows/WebView2 validation with representative ComfyUI MP4/WebM files is still required.

### Follow-up work
- Add explicit user-configured FFmpeg/FFprobe paths and accurate capability detection.
- Add bounded process lifecycle, progress, cancellation, timeout, and cleanup before larger media jobs.
- Implement optional trim/stitch workflows from Issue #32. Prefer stream-copy where safe; provide CPU fallback; offer NVENC/NVDEC/CUDA-filter paths only when the installed FFmpeg build actually supports them and benchmarks show a benefit.
- Keep original media unchanged and require explicit output destinations.
- Explore workflow export/opening and generation-family grouping only where metadata provides reliable evidence.
- Defer local AI curation unless a future explicit opt-in and resource budget justify it.

## Phase 4 — Large-library performance and thumbnail pipeline

**Status: in progress.**

### True virtualization
- Replace render-all grid and list rendering with viewport-based virtualization.
- Keep DOM/component counts bounded as library size grows.
- Preserve stable selection, keyboard navigation, multi-select, context menus, filtering, scroll anchoring, and viewer navigation as virtualized items mount and unmount.
- Keep off-screen items from triggering full-size image or video decoding.
- Validate responsive grid/masonry sizing, row measurements, and layout changes.

Issue #41 tracks requirements. Draft PR #42 remains open and unmerged. The latest scroll-origin correction (commit `071cbca`) passes both web and Rust CI workflows, including security/dependency checks. It is not considered complete until Windows runtime behavior and large-library benchmarks pass. It is not considered complete until Windows runtime behavior and large-library benchmarks pass.

### Memory-only thumbnail pipeline
- Benchmark WebP and AVIF for decode/encode latency, quality, memory, and actual scrolling responsiveness.
- Choose the format based on end-to-end results, not file size alone.
- Use a bounded in-memory cache, bounded decode concurrency, lazy loading, deterministic eviction, and reliable object URL/bitmap cleanup.
- Do not generate thumbnails for the entire library in the background.
- Do not intentionally write thumbnail caches, temporary preview files, or a database.
- Avoid full-video decoding for off-screen cards.

Issue #35 tracks this work. Use deterministic 1k, 10k, and 50k datasets where feasible; record at least three runs and compare medians.

## Phase 5 — Desktop security and privacy foundations

**Status: planned; mobile security design exists, implementation deferred.**

- Keep the Windows app local-only by default.
- Review native permissions and keep Tauri commands thin, narrow, and testable.
- Establish safe filesystem boundaries before adding privileged file operations.
- Bound metadata parsing, media jobs, memory use, process lifetime, and concurrency.
- Ensure all owned jobs and child processes stop cleanly on cancellation and application shutdown.
- Keep remote access disabled; do not add a listener as part of ordinary desktop gallery functionality.

PR #39 documents a proposed future Windows sharing and pairing design for Safari and native iOS clients. It is design-only: no listener, endpoint, pairing flow, certificate authority, or mobile file operation is implemented by that PR.

## Phase 6 — Complete desktop UI/UX redesign

**Begins only after Phases 1–5 are complete.**

Redesign the desktop workspace as a coherent product rather than a series of disconnected visual tweaks.

- Refine the Library/navigation, gallery, viewer, and Inspector as one workspace.
- Improve density controls, layout presets, panel resizing, selection, contextual actions, keyboard navigation, focus, and accessibility.
- Organize metadata into clear Generation, Workflow, and File sections.
- Improve long-prompt reading/search, field-level copy, missing metadata states, and unsupported-format feedback.
- Refine fullscreen viewing, zoom/pan, fit/original-size controls, and image/video navigation.
- Maintain Light, Dark, and Auto modes and the established visual styles.
- Use restrained transitions, reduced-motion support, and effects that do not create unnecessary GPU work.
- Do not introduce a new UI framework or persistence layer merely to restyle the application.

## Phase 7 — Evaluate desktop UI technologies

**Begins only after Phase 6 is finalized.**

Keep Tauri as the production baseline while comparing alternatives in isolated, limited prototypes.

- **Tauri + React:** baseline; measure the optimized production candidate.
- **GPUI + Rust:** existing native Rust UI candidate; evaluate Windows runtime stability, feature parity, accessibility, packaging, and resource use.
- **WinUI 3:** evaluate as a Windows-native alternative if it can answer concrete integration, UX, or deployment questions.
- **Flutter:** treat as a limited feasibility candidate, not a planned desktop rewrite. Its cross-platform strengths do not automatically outweigh the extra framework/runtime when the product is Windows-first and the future iPhone app can be a separate native SwiftUI application.

Use the same gallery fixtures and implement the same representative workflows. Compare:
- Cold startup and time to first usable gallery.
- 1k/10k/50k library scrolling and input responsiveness.
- RAM, CPU, GPU/VRAM, and idle activity.
- Thumbnail throughput and cleanup.
- Keyboard, accessibility, native window behavior, and Windows integration.
- Installer size, installed footprint, update behavior, and runtime prerequisites.

Do not build multiple full applications in parallel. Do not select a winner based on a demo, synthetic benchmark, or visual appearance alone.

## Phase 8 — Production validation and desktop release decision

- Validate the complete Windows application on supported Windows versions and WebView2/runtime configurations.
- Test real ComfyUI outputs, representative image/video formats, large libraries, long sessions, and recovery from malformed/unsupported files.
- Confirm feature parity for any UI candidate before considering replacement.
- Test clean installation, upgrades, uninstall, and recovery.
- Measure cold startup, scrolling, CPU/GPU/RAM, disk writes, installer size, and installed footprint.
- Confirm no unnecessary background activity and reliable process shutdown.
- Retain Tauri if an alternative does not demonstrate a repeatable overall improvement without unacceptable feature, accessibility, reliability, or packaging regressions.

## Phase 9 — Dedicated security hardening

**Reserved near release; not yet completed.**

Conduct a documented, threat-model-driven review of:
- Application permissions and native command boundaries.
- Dependencies, supply-chain exposure, and bundled components.
- Filesystem roots, path traversal, symlinks/reparse points, and time-of-check/time-of-use risks.
- Malformed media and metadata parsing, size limits, and resource exhaustion.
- Process invocation, arguments, timeouts, cancellation, output validation, and cleanup.
- Data handling, local privacy, logs, and unintended disk/network activity.
- Regression tests for every verified issue and a final Windows validation pass.

Patch verified vulnerabilities and rerun relevant tests. Do not claim the review is complete until evidence and results are recorded.

## Phase 10 — Optional native iPhone companion

**Deferred until the Windows desktop product is complete and passes its release gates.**

The intended direction is a separate native SwiftUI companion for personal use, supported by a shared Rust-backed Windows service where practical.

- Secure, explicit pairing and per-device credentials.
- Read-only gallery browsing and media viewing first.
- Optional access over the user's home LAN, an existing Tailscale network, or a manually enabled Windows Mobile Hotspot; no cloud relay, port forwarding, or automatic network reconfiguration.
- Safari support may provide a responsive browser client using the same service and permission model.
- iOS Files integration is a separate opt-in. File Provider may materialize remote files as iOS-managed local copies; zero persistent iPhone storage cannot be guaranteed.
- Add uploads, downloads, moves, and Recycle Bin deletion only behind separately granted permissions and validated filesystem boundaries.
- No App Store release is required by the current personal-use direction.

Mobile implementation must not delay or compromise completion of the Windows application.

## Release and completion gates

A phase is complete only when its acceptance criteria, automated tests, and applicable Windows runtime validation are satisfied. Draft PRs, design documents, and passing CI alone do not prove a feature is production-ready.

For each release, record:
- Version and shipped feature list.
- Installer size and installed footprint.
- Startup and large-library benchmark results.
- Idle and peak CPU/RAM/GPU/VRAM.
- Disk writes and background activity.
- Known limitations and manual validation coverage.

The success condition is a polished, reliable Windows desktop gallery that makes large ComfyUI image/video collections pleasant to browse, exposes useful generation context, provides practical local media tools, and remains efficient and compact. The iPhone companion is an optional next chapter—not a dependency for desktop completion.

## Related tracking

- [Project roadmap issue #20](https://github.com/SumDimHub/ComfyGallery2/issues/20)
- [Issue #32 — Optional NVIDIA-accelerated video editing](https://github.com/SumDimHub/ComfyGallery2/issues/32)
- [Issue #35 — Memory-only thumbnail pipeline](https://github.com/SumDimHub/ComfyGallery2/issues/35)
- [Issue #41 — True gallery virtualization](https://github.com/SumDimHub/ComfyGallery2/issues/41)
- [PR #28 — Video storyboards](https://github.com/SumDimHub/ComfyGallery2/pull/28)
- [PR #29 — Native media-tool discovery](https://github.com/SumDimHub/ComfyGallery2/pull/29)
- [PR #39 — Mobile access security design (documentation only)](https://github.com/SumDimHub/ComfyGallery2/pull/39)
- [PR #42 — Gallery virtualization](https://github.com/SumDimHub/ComfyGallery2/pull/42)
- [Desktop architecture decision](docs/ARCHITECTURE_OVERHAUL.md)
