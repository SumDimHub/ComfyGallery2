# Security & Privacy

ComfyGallery 2 is a **local-first Windows desktop gallery**. This document describes the security controls observed in the source, the limits of those controls, and how to report a potential vulnerability.

> **Security review status:** Static source/configuration review only. This is not a penetration test, formal security audit, or guarantee that the application is free of vulnerabilities.

---

## At a glance

| Area | Current status |
| --- | --- |
| Application permissions | Tauri `core:default` capability only; no filesystem or shell plugin permissions configured |
| Custom native commands | No custom Tauri invoke commands registered in the reviewed application entry point |
| Content Security Policy | Restrictive policy with explicit restrictions on objects, frames, base URLs, and form submissions |
| Media metadata | Bounded browser-side PNG metadata parsing and bounded workflow JSON imports |
| Media decoding | Delegated to Windows WebView2; not independently sandboxed or fuzzed by this project |
| Password-protected app lock | Not implemented |
| Installer signing | Authenticode publisher signing not configured |

## 1. Local-first privacy

The application is designed to work without a cloud account:

- No account or cloud AI credentials are required.
- The application does not include analytics or crash-reporting SDKs.
- Preferences are held in memory for the current session and reset when the app closes.
- Imported gallery content is not saved as an app-managed media library.

**Operating-system caveat:** Windows and the WebView2 runtime may create caches, logs, thumbnails, or other runtime data outside the application's control. The application cannot guarantee that the operating system never writes data to disk.

**No secure-vault claim:** ComfyGallery does not currently provide a password-protected application lock. It should not be treated as a secure vault or as protection from another person who can access your Windows account.

## 2. Application permissions and web security

The reviewed Tauri configuration:

- Grants the main window only `core:default`.
- Does not configure filesystem, shell, or arbitrary-process plugin permissions.
- Registers no custom Tauri commands or invoke handlers in the current Rust application entry point.

The Content Security Policy (CSP) restricts script execution to the application origin and limits connections to the Tauri IPC endpoint. It also explicitly denies embedded objects, frames, base-URL overrides, and form submissions.

The repository's privacy/CSP check verifies that the required restrictive directives remain present. This is a configuration guard, not a complete browser security assessment.

## 3. File import and media handling

### Supported file handling

- Image and video imports use explicit extension allowlists; unsupported extensions are skipped.
- Workflow JSON imports are limited to **16 MiB**.
- Browser-side PNG metadata reads are limited to **16 MiB**.
- PNG metadata parsing bounds chunk handling and decompression to reduce malformed-file and decompression-bomb risks.
- Custom background image uploads are restricted to supported raster extensions, checked for MIME mismatches, limited to **10 MiB**, and rejected when dimensions exceed **8192 px per side** or **40 megapixels**.

These checks reduce exposure to malformed inputs and excessive resource consumption. File extensions and MIME types are not proof that a file's contents are safe.

### Decoder boundary

Image and video decoding is handled by the platform's WebView2/browser engine. The application does not independently decode or fully validate every image/video container structure. A malformed media file may still exercise bugs in WebView2, Windows, graphics drivers, or other platform components.

Keep Windows, WebView2 Runtime, GPU drivers, and application dependencies up to date. Do not open media from untrusted sources merely because its extension is supported.

### Dormant native parser

The Rust-side parser at `src-tauri/src/png_metadata.rs` is not declared as an active module from the reviewed Rust entry point and is not exposed through a Tauri command. Its limits must **not** be counted as active runtime protections. The active PNG metadata parser is the browser-side implementation in `utils/fileHelpers.ts`.

## 4. Automated tests and recent reliability work

The automated media regression tests exercise the active JavaScript metadata parser and file-extension allowlists. Coverage includes:

- Invalid PNG signatures and truncated chunks.
- Malformed JSON and compressed metadata.
- Unsupported compression methods.
- Per-chunk, cumulative, and decompressed metadata limits.
- Data appearing after the PNG `IEND` marker.
- Unsupported extensions and malformed media-import cases.

The latest gallery reliability work also adds regression coverage around repaired gallery interactions, accessible advanced-filter state, preview-cache refresh, object-URL cleanup, and safe audio initialization. These changes improve UI reliability and resource lifecycle handling; **they are not additional media-decoder security boundaries**.

A benign Windows/WebView2 manual test procedure is available in [Media import security testing](docs/media-security-testing.md).

### What the tests do not cover

The automated suite does not:

- Fuzz or directly test WebView2's native image/video decoders.
- Prove that arbitrary image or video files are safe.
- Exercise every end-to-end React import, thumbnail, and playback scenario.
- Replace a penetration test or a formal security audit.

Passing CI is useful evidence that tested behaviors remain intact, not proof that the application has no vulnerabilities.

## 5. Installer integrity and signing

The Windows installer helper downloads the MSI from this repository's GitHub Releases and compares its file size and SHA-256 digest with the release metadata before launching Windows Installer.

This is an **integrity check against GitHub's published metadata**. It is not an independent publisher-authentication mechanism and does not establish that an installer was signed by a verified ComfyGallery publisher.

Authenticode signing remains a separate release-engineering task that requires a trusted code-signing certificate. Until then, do not interpret the checksum check as a publisher signature.

## 6. Review scope and limitations

The source/configuration review documented here covered the Tauri configuration and capability file, Rust entry points, frontend import and metadata parsing paths, media viewer, settings upload path, package manifest, CI workflow, and privacy guard.

The review did not execute the application against malicious media, fuzz WebView2 or native decoders, test installer behavior on a clean Windows machine, inspect the WebView2 runtime, or assess the security of an individual Windows installation.

The underlying static review was conducted on **December 12, 2026**. Later changes to gallery layout, filtering, preview lifecycle, and audio startup were merged separately. Their regression tests improve confidence in those specific behaviors but do not convert this document into a fresh full security audit.

---

## 7. Reporting a vulnerability

Please do not publish exploit details, malicious sample files, private prompts, or personal media in a public issue.

1. Check whether GitHub's **Private vulnerability reporting** is enabled for this repository and use it if available.
2. If it is not available, contact the repository maintainer privately before sharing technical details.
3. Include the affected app version or commit, Windows version, reproduction steps, and relevant logs.
4. Remove personal file paths, private prompts, and unrelated personal information from diagnostic material.

For ordinary bugs and feature requests, use [GitHub Issues](https://github.com/SumDimHub/ComfyGallery2/issues).

---

*This document describes the reviewed project state and known limitations. It is informational and does not guarantee that ComfyGallery 2 is secure for every file, system, or use case.*
