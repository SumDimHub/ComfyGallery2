# ComfyGallery iOS companion

A native SwiftUI companion for the ComfyGallery 2 Windows desktop application. This is a personal-use project; App Store distribution is not a requirement.

## Project status

**Foundation scaffold only — not yet connected to a running Windows service.**

The current source establishes:
- SwiftUI app structure with Library, Transfers, and Connection tabs.
- HTTPS-only API transport boundary.
- Keychain storage helper for per-device credentials.
- Connection-mode model for Home Wi-Fi, existing Tailscale, and Direct hotspot.

The desktop API, secure pairing flow, media browsing, transfers, and Files integration are not implemented yet. The app intentionally does not pretend to connect to endpoints that do not exist.

## Build

Requirements:
- macOS with a current Xcode release
- XcodeGen

From this directory:

~~~sh
xcodegen generate
xcodebuild -project ComfyGalleryCompanion.xcodeproj -scheme ComfyGalleryCompanion -sdk iphonesimulator -configuration Debug CODE_SIGNING_ALLOWED=NO build
~~~

To install on a personal iPhone, open the generated project in Xcode, select your iPhone, choose your personal Apple development team, and run it. A free Apple account may be sufficient for personal development signing, but provisioning and re-signing limitations apply. No signing certificates or provisioning profiles belong in this repository.

## Architecture

- The Windows app owns the media library and exposes a local service only after explicit opt-in.
- Safari and the SwiftUI app use the same authenticated API and capability model.
- Credentials belong in Keychain; do not store bearer tokens in UserDefaults or source control.
- The Files app integration is planned as a File Provider extension. SMB is only a possible fallback after a security review; it must not bypass the same approved-root and revocation rules.
- Home LAN, existing Tailscale, and Direct Windows Mobile Hotspot are private connection routes. No cloud relay or public exposure is planned.

See [Issue #37](https://github.com/SumDimHub/ComfyGallery2/issues/37), [server security requirements](https://github.com/SumDimHub/ComfyGallery2/issues/33), and [mobile file operations](https://github.com/SumDimHub/ComfyGallery2/issues/34).
