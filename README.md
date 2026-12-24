<p align="center">
  <img src="public/comfygallery-mark.svg" width="104" height="104" alt="ComfyGallery logo">
</p>

<h1 align="center">ComfyGallery 2</h1>

<p align="center">
  A local-first Windows desktop gallery built specifically for ComfyUI-generated images, videos, and workflow metadata.
</p>

<p align="center">
  <strong>Browse generations. Inspect prompts and workflows. Keep your media on your machine.</strong>
</p>

<p align="center">
  <a href="https://github.com/SumDimHub/ComfyGallery2/releases/latest">Download for Windows</a>
  ·
  <a href="https://github.com/SumDimHub/ComfyGallery2/issues/20">Development roadmap</a>
  ·
  <a href="https://github.com/SumDimHub/ComfyGallery2/issues">Report an issue</a>
  ·
  <a href="SECURITY.md">Security notes</a>
</p>

---

## What it is

ComfyGallery 2 is a Windows desktop gallery and viewer for people who generate images and videos with **ComfyUI**. It brings local output folders into a focused workspace for browsing generations, viewing media, and inspecting the prompt and workflow information embedded in supported files.

It is not intended to be a general-purpose photo-management suite or a cloud gallery. The current desktop application uses **Tauri, React, and TypeScript**, with native Rust capabilities where needed.

## Current capabilities

### Gallery and media viewing
- Browse supported image and video files from local folders.
- Search, filter, and switch between available gallery layouts.
- Open a dedicated media viewer with image and video playback controls.
- Compare images using the available comparison views.
- Use session-level favorites and playlists.
- Control gallery density, layout, themes, and preview behavior.

### ComfyUI metadata
- Parse supported embedded ComfyUI prompt and workflow metadata from PNG images.
- Inspect generation details such as prompts, seed, steps, CFG, and dimensions when those values are present and recognized.
- Copy positive prompts, negative prompts when available, and raw metadata.
- Handle supported classic KSampler and modular workflow metadata, including nested workflow structures.
- Keep metadata parsing bounded and local to the selected media workflow.

### Desktop experience
- Light, dark, automatic, and OLED-oriented appearance options are available.
- Keyboard navigation, filtering, and command-palette workflows help keep common actions accessible.
- The application is designed to run locally without requiring a cloud account.

Feature availability depends on the media format and the metadata actually embedded by the generating workflow. Missing metadata is not necessarily an error.

## Development status

The project is being developed in phases. The status below distinguishes released functionality from work that is still under review or planned.

| Area | Current status |
| --- | --- |
| Core Tauri desktop gallery and media viewer | Available in the published application |
| ComfyUI metadata inspection and copy tools | Merged into the main source branch |
| On-demand video storyboard | In progress — [PR #28](https://github.com/SumDimHub/ComfyGallery2/pull/28), not yet merged |
| Native FFmpeg/FFprobe discovery | In progress — [PR #29](https://github.com/SumDimHub/ComfyGallery2/pull/29), not yet merged |
| Memory-only WebP/AVIF thumbnail pipeline | Planned — [Issue #35](https://github.com/SumDimHub/ComfyGallery2/issues/35) |
| Optional FFmpeg video editing with NVIDIA acceleration and CPU fallback | Planned — [Issue #32](https://github.com/SumDimHub/ComfyGallery2/issues/32) |
| Secure iPhone access over home Wi-Fi, Tailscale, or a direct Windows hotspot | Planned — [Issue #33](https://github.com/SumDimHub/ComfyGallery2/issues/33) |
| Authenticated iPhone uploads, downloads, moves, and safe deletion | Planned — [Issue #34](https://github.com/SumDimHub/ComfyGallery2/issues/34) |
| Later UI redesign and native Rust/GPUI evaluation | Future phases, after the earlier roadmap phases |

See the full [phase-by-phase roadmap](https://github.com/SumDimHub/ComfyGallery2/issues/20). Open pull requests are not part of a published release until they are merged and packaged.

## Download and install

**Latest published Windows release: [v0.2.8](https://github.com/SumDimHub/ComfyGallery2/releases/tag/v0.2.8).**

1. Open the [latest release](https://github.com/SumDimHub/ComfyGallery2/releases/latest).
2. Download the Windows .exe setup installer.
3. Run it and follow the Windows setup prompts.
4. Launch ComfyGallery 2 from the Start menu.

The .exe setup installer is the recommended option for most users; an MSI is also available on the release page. You do not need Node.js, Rust, Git, or a terminal to use the installed application.

The repository's [installer helper](Install-ComfyGallery.bat) downloads the published MSI and checks its size and SHA-256 digest against GitHub release metadata before starting Windows Installer. See the [installation and update guide](docs/INSTALLATION.md) for details.

### Release versus development source

The published v0.2.8 installer does not include every improvement currently present in the main branch or in open pull requests. In particular, work under review for storyboards and native media-tool discovery is not included in that installer. Check the Releases page for packaged features rather than assuming that every roadmap item is already available.

## Privacy and security

ComfyGallery is designed around local-first use:

- No account or cloud AI credentials are required for the current local gallery workflow.
- The application does not include analytics or crash-reporting SDKs.
- Preferences are held in memory for the current session and reset when the app closes.
- Imported gallery content is not saved as an app-managed media library.
- The current Tauri app grants only its core default capability; it does not configure filesystem, shell, or arbitrary-process plugin permissions.

**Important limitations:**

- A password-protected app lock is not currently implemented. Do not treat ComfyGallery as a secure vault or as a boundary against someone who can access your Windows account.
- Image and video decoding is handled by the platform WebView2 runtime. File-extension checks and bounded metadata parsing improve robustness, but they are not a guarantee that every media file is safe.
- The installer helper's SHA-256 comparison checks download integrity against GitHub's release metadata; it is not an Authenticode publisher signature.
- Windows and WebView2 may create their own caches, logs, or runtime data outside the application's control.
- Remote/mobile access is not currently available in the released application. The proposed companion features remain disabled by design until their authentication and security requirements are implemented and validated.

See [SECURITY.md](SECURITY.md) for the scope and limitations of the project's security review, and [the media-import test plan](docs/media-security-testing.md) for automated and manual testing notes.

## Performance direction

The goal is a responsive gallery that does not compete unnecessarily with ComfyUI for system resources. Development prioritizes bounded work, lazy media loading, controlled concurrency, and cleanup of temporary in-memory resources.

The performance target includes modern Windows systems such as an RTX 5080, Ryzen 7 9800X3D, and 32 GB RAM, but these are optimization reference specifications—not minimum requirements. CUDA, Tensor Cores, NVENC, and NVDEC will only be used where the relevant software and hardware support is detected and measurements justify the added complexity or resource use.

A key planned requirement is that generated gallery thumbnails should remain memory-only: the application should not intentionally write thumbnail caches or temporary preview files to disk. Platform/runtime behavior is outside the application's direct control.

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

## Project status and contributions

ComfyGallery 2 is actively evolving. The **main** branch can contain improvements that have not yet been included in a published Windows installer. Follow the [roadmap](https://github.com/SumDimHub/ComfyGallery2/issues/20), [open pull requests](https://github.com/SumDimHub/ComfyGallery2/pulls), and [Releases](https://github.com/SumDimHub/ComfyGallery2/releases) to distinguish planned work, reviewed source changes, and shipped builds.

A separate native-GUI experiment is evaluated independently. It is not part of the current production application and is not a supported replacement.

Bug reports, feature requests, and suggestions are welcome through [GitHub Issues](https://github.com/SumDimHub/ComfyGallery2/issues). When reporting a bug, include your Windows version, ComfyGallery version, reproduction steps, and relevant error messages. Remove private prompts, personal file paths, and sensitive media before sharing diagnostics.

---

<p align="center">
  <a href="https://github.com/SumDimHub/ComfyGallery2/releases">Releases</a>
  ·
  <a href="https://github.com/SumDimHub/ComfyGallery2/issues">Issues</a>
  ·
  <a href="https://github.com/SumDimHub/ComfyGallery2">Source code</a>
</p>
