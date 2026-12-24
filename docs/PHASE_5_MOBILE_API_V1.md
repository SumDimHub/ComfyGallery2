# ComfyGallery mobile API v1 contract

**Status:** proposed contract for the Phase 5 implementation. No endpoint in this document should be treated as live until implemented and tested.

## Principles

- One Windows service and one authorization layer for Safari and the native SwiftUI app.
- HTTPS only. No plaintext fallback.
- Read-only by default. No arbitrary filesystem paths or generic file operations.
- Version every route under `/api/v1`.
- JSON responses use UTF-8 and a stable error envelope.
- Media content is streamed with bounded response sizes and optional HTTP byte ranges.
- The desktop UI is authoritative for pairing, root selection, permissions, and revocation.

## Authentication

### Native app

Use a per-device opaque bearer credential in the HTTP Authorization header. Store it only in iOS Keychain. Never put credentials in URLs, logs, QR codes after initial exchange, or UserDefaults.

### Safari

Use a server-managed session cookie with `Secure`, `HttpOnly`, and `SameSite=Strict`. The mobile web UI and API must be same-origin. State-changing requests (reserved for a later write-capability phase) require strict Origin validation and a CSRF token.

### Pairing

Pairing must be approved in the Windows desktop UI. A short-lived, single-use pairing challenge is exchanged for a device-specific credential only after local approval. The QR payload carries no reusable long-lived secret. The precise challenge encoding and TLS trust bootstrap must be finalized before implementation.

## Common response shapes

Success responses are endpoint-specific JSON objects.

Errors use:

```json
{
  "error": {
    "code": "unauthorized",
    "message": "This device is not authorized.",
    "requestId": "opaque-request-id"
  }
}
```

Do not include local filesystem paths, stack traces, secrets, or internal exception text in client-visible errors.

## Read-only endpoints

| Method | Route | Authentication | Purpose |
|---|---|---|---|
| GET | `/api/v1/status` | Paired | Minimal service/API status and current sharing state |
| GET | `/api/v1/session` | Paired | Current device identity, expiry, and granted capabilities |
| GET | `/api/v1/library/roots` | Paired | List only roots explicitly approved for this device |
| GET | `/api/v1/media` | Paired | Paginated media listing with filters and opaque cursor |
| GET | `/api/v1/media/{mediaId}` | Paired | Safe metadata for one opaque media identifier |
| GET | `/api/v1/media/{mediaId}/content` | Paired | Stream original media; bounded ranges supported |
| GET | `/api/v1/media/{mediaId}/thumbnail` | Paired | Generate/serve a bounded in-memory preview; no persistent thumbnail writes |

No endpoint accepts a client-supplied absolute or relative filesystem path. Media IDs are opaque, scoped to the current library configuration, and re-authorized on every request.

## Listing and filtering

The listing endpoint supports bounded pagination. The server chooses a conservative default and hard maximum page size. Cursors are opaque, validated, and short-lived.

Filters are allowlisted and typed (for example media kind, filename substring, and date range). The server must not translate arbitrary query text into filesystem paths, shell commands, or unbounded recursive scans.

The response includes only fields needed by the gallery: opaque ID, display filename, media kind, dimensions/duration when safely available, file size, modified time, and supported ComfyUI metadata summary. Full prompt/workflow metadata is returned only through the item metadata endpoint and remains subject to parser limits.

## Media streaming

- Authenticate and authorize before opening the file.
- Enforce approved-root containment at the filesystem-handle level.
- Set a safe content type based on validated media inspection, not solely the extension.
- Support only bounded byte ranges; reject malformed or excessive ranges.
- Do not buffer entire large videos in memory.
- Do not create persistent thumbnails, preview files, or temporary media copies.
- Re-check device revocation during long-lived streams and terminate the stream when access is withdrawn.

## Capability model

V1 grants read-only capabilities only:

- `library.list`
- `media.metadata.read`
- `media.content.read`
- `media.thumbnail.read`

Future capabilities are separate grants and are not part of V1:

- `media.upload` (only to an explicitly approved import root)
- `media.move` (only between approved roots)
- `media.rename` and `folder.create` (within approved roots)
- `media.recycle` (Windows Recycle Bin only)

The server must check capabilities on every operation; hiding a UI button is not authorization. A device without a write grant must be unable to invoke write operations directly.

## Limits and status codes

Implementation must define and test explicit limits for request headers, JSON bodies, page size, filename length, concurrent streams, per-device request rate, stream duration/idle timeout, byte ranges, and media metadata parsing.

Use conventional status codes: 400 malformed request, 401 missing/invalid/expired credential, 403 capability denied, 404 unknown or unauthorized opaque media ID, 413 request too large, 416 invalid range, 429 rate limited, and 503 sharing disabled/stopping. Avoid responses that reveal whether an unauthorized path or file exists.

## Connection modes

The same API and policy apply over:
- selected home LAN interface;
- existing authorized Tailscale interface;
- user-enabled Windows Mobile Hotspot interface.

The selected route is transport metadata only. It does not grant access. The server binds only to the interface explicitly selected by the user and stops when sharing is disabled or the app exits.

## Compatibility and evolution

- Clients send an API version expectation and handle unsupported versions explicitly.
- Additive response fields are allowed; changing/removing fields or authorization semantics requires a version change.
- Safari and SwiftUI contract tests must exercise the same endpoint fixtures and authorization cases.
- Files integration must use the same device identity, capabilities, and root allowlist; it must not introduce a parallel bypass.

## Implementation dependencies

Before enabling a live service, resolve the Safari-compatible HTTPS trust bootstrap, Windows handle-based root containment/reparse-point policy, pairing challenge exchange, and bounded streaming implementation. Track the threat model and release gates in the companion security document.
