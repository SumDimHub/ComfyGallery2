# Security review

Review date: 2026-12-12  
Reviewed branch: `main` at the time of review  
Review type: static source/configuration review; not a penetration test or formal security audit.

## Scope

Reviewed the Tauri configuration and capability file, Rust entry points, frontend import and metadata parsing paths, media viewer, settings upload path, package manifest, CI workflow, and privacy guard.

## Existing protections observed

- The app uses a restrictive Content Security Policy: scripts are limited to the app origin, and network connections are limited to Tauri IPC.
- The Tauri capability grants only `core:default`; no filesystem, shell, or arbitrary process plugin permissions are configured.
- The Rust application currently registers no custom Tauri commands or invoke handlers.
- Frontend imports are limited to explicit image/video extensions; unsupported files are skipped.
- JSON workflow imports and browser-side PNG metadata reads have 16 MiB limits.
- PNG metadata decompression is bounded in the browser parser.
- No `eval`, `new Function`, or `dangerouslySetInnerHTML` use was found in the reviewed frontend source.
- CI runs dependency auditing, privacy/CSP checks, TypeScript checking, frontend builds, Rust checks, and Rust dependency auditing.

## Automated media regression coverage

The PNG metadata parser regression suite exercises the active browser-side parser and extension allowlists. It covers malformed and truncated chunks, invalid signatures, malformed JSON and compressed metadata, unsupported compression methods, per-chunk/cumulative/decompressed metadata limits, and data after the PNG `IEND` marker. The Windows manual checklist is documented in `docs/media-security-testing.md`.

These tests do not invoke WebView2's native image/video decoders or simulate the full React import and playback workflow. They must not be described as decoder fuzzing or as proof that arbitrary media is safe.

## Changes in this hardening PR

The CSP now explicitly denies embedded objects, frames, base-URL overrides, and form submissions. The privacy guard checks that all four directives remain present, so a future configuration edit cannot silently remove them without failing CI.

## Findings and follow-up work

1. **Custom background image uploads are now bounded.** This PR restricts the selection to supported raster extensions, rejects MIME mismatches, caps the source file at 10 MiB, decodes it before use, and rejects dimensions above 8192 px per side or 40 megapixels. This reduces avoidable memory pressure; it does not replace keeping the platform image decoder updated.
2. **The native PNG metadata parser is currently dormant.** `src-tauri/src/png_metadata.rs` is not declared as a module from the Rust entry point and is not exposed through a Tauri command. Its limits therefore must not be treated as active runtime protections. The active metadata parser is the bounded browser-side implementation in `utils/fileHelpers.ts`.
3. **Image decoding remains delegated to the platform browser engine.** The app validates extensions and bounds metadata parsing, but it does not independently decode or fully validate image/video container structures. Keep WebView2 and application dependencies updated.
4. **Installer checksum verification is not publisher authentication.** The installer helper compares the MSI against the SHA-256 digest returned by the GitHub Releases API. This detects a mismatch against that API response, but does not provide an independent publisher signature. Authenticode signing remains a separate release-engineering task requiring a trusted code-signing certificate.

## Limitations

This review did not execute the app against malicious media, fuzz WebView2 or native decoders, test Windows installer behavior on a clean machine, inspect the WebView2 runtime, or verify the security of the user's Windows environment. The automated media regression suite is limited to the JavaScript metadata parser and file-extension allowlists. Passing CI is useful evidence, not proof that the application has no vulnerabilities.

## Reporting

Please report suspected vulnerabilities privately to the repository maintainers rather than publishing exploit details in an issue. A dedicated security contact or GitHub private vulnerability reporting should be configured by the repository owner.
