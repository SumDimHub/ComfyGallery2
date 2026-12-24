# Phase 5 mobile access: threat model

**Status:** design baseline for implementation; not a claim that mobile sharing is implemented.

## Security goals

ComfyGallery may optionally expose a small, authenticated read-only service to the owner's iPhone on a deliberately selected private interface. The same Windows service, media-root allowlist, device identity, and authorization decisions must govern Safari and the native SwiftUI app. Later Files integration must use those same decisions.

The service must fail closed. Sharing is off by default, no listener exists while sharing is off, and disabling sharing or exiting ComfyGallery stops accepting requests and invalidates active sessions.

## Assets to protect

- Files and metadata under explicitly approved ComfyUI output roots.
- Other files, Windows user data, credentials, application configuration, and files outside approved roots.
- Pairing secrets, device credentials, TLS private keys, and session state.
- Integrity of originals: remote browsing must not modify or delete source media.
- Availability of the desktop app and the user's local network.

## Trust boundaries

1. **Windows desktop process:** authoritative policy owner. It selects interfaces and approved roots, approves pairing, grants capabilities, and revokes devices.
2. **Mobile service:** a narrow API hosted by the desktop process or a tightly scoped child process. It has no generic filesystem or shell interface.
3. **Network:** home LAN, existing Tailscale, or a user-enabled Windows Mobile Hotspot. These are transport paths, not proof of device identity.
4. **Clients:** Safari and the native SwiftUI app are untrusted until paired. A paired device is still limited to its explicit capabilities.
5. **Filesystem:** media roots may contain symlinks, junctions, reparse points, hard links, races, and malicious filenames. String-prefix path checks are not a security boundary.

## Threats and required mitigations

| Threat | Required mitigation |
|---|---|
| Unpaired device scans or accesses the service | Pairing approval in the desktop UI; no media endpoints before authentication; rate-limited pairing attempts |
| Stolen or copied device token | Random per-device credentials; store native token in iOS Keychain; browser session in secure, HttpOnly, SameSite cookie; expiry and immediate revocation |
| Network interception or impersonation | HTTPS only; explicit certificate trust bootstrap; no insecure TLS bypass and no HTTP downgrade |
| Cross-site request abuse against Safari | Same-origin UI/API; strict Origin validation; CSRF token for state-changing requests; restrictive security headers |
| Path traversal or crafted filenames | Opaque media identifiers; server-side root mapping; canonicalization plus handle-based containment checks; reject traversal and unsupported paths |
| Junction, symlink, or reparse-point escape | Resolve and validate every filesystem object at open/use time; do not follow attacker-controlled reparse points; protect against TOCTOU races |
| Resource exhaustion | Request/body/range limits, bounded concurrent streams, timeouts, pagination, decode limits, and per-device rate limits |
| Malicious or malformed media | Treat metadata and filenames as untrusted; bounded parsers and media decoders; never execute embedded workflow content |
| Unauthorized write/destructive action | V1 is read-only. Future write capabilities are separate, disabled by default, and checked server-side for every operation |
| Compromised or revoked client keeps access | Re-check device status/capabilities on each request and stream chunk; revoke sessions and cancel active streams |
| Service accidentally exposed publicly | Explicit interface selection; reject loopback/public/unspecified interfaces unless separately reviewed; no router port forwarding or cloud relay |
| App shutdown leaves listener running | Own listener lifecycle; deterministic stop on disable, app exit, crash recovery, and configuration change |

## Pairing and identity rules

- Pairing is initiated from the Windows desktop UI and requires an explicit local approval action.
- Pairing codes/QR payloads are short-lived, single-use, high-entropy, and rate-limited. They must not contain a reusable long-term token.
- Each approved device receives a distinct credential and display identity. Revoking one device must not affect others.
- Credentials are never logged, placed in URLs, written to ordinary preferences, or committed to source control.
- Desktop UI shows paired devices, last-seen information, granted capabilities, and a one-action revoke control.
- Native credentials live in Keychain. Safari uses a narrowly scoped secure session cookie; bearer tokens must not be exposed to page JavaScript.
- Re-pairing is required after credential revocation or expiry.

## Transport and certificate trust gate

All clients require HTTPS. The transport must work for LAN, Tailscale, and direct hotspot without relying on public internet or a cloud relay.

**Do not ship a TLS design that only works in the native app.** Native certificate pinning does not solve Safari's trust requirements. Before implementation is considered complete, select and document a practical iOS trust bootstrap that Safari accepts, including first-use verification, certificate rotation, revocation, and recovery. Never add a "continue anyway", disabled certificate validation, or silent plaintext fallback.

Apple's documented behavior creates a real setup step: a manually installed root certificate profile is not automatically trusted for SSL/TLS. The user must enable full trust under **Settings → General → About → Certificate Trust Settings**. Apple recommends managed deployment for organizations, which is not a fit for this personal-use setup. See [Apple's certificate trust instructions](https://support.apple.com/en-us/102390) and [Apple's HTTPS test-server guidance](https://developer.apple.com/library/archive/qa/qa1948/_index.html).

**Candidate design to prototype:** create a local private CA on Windows; protect its private key with Windows DPAPI; issue server certificates with SANs for the selected LAN/Tailscale/hotspot addresses; export only the public root certificate in a configuration profile; and show a SHA-256 fingerprint on the Windows desktop for out-of-band verification during installation. The native app and Safari then use normal system TLS validation. Address changes require reissuing the leaf certificate, not trusting a new CA. CA rotation must have an explicit profile-removal/reinstall flow. This candidate is not approved until tested on a real iPhone and reviewed for secure bootstrap, key protection, and certificate lifecycle.

A self-signed leaf certificate with a browser warning is not an acceptable finished Safari experience. Tailscale transport does not remove the need to authenticate the desktop application service.

## Filesystem rules

- Configure approved roots explicitly in the desktop UI; never infer permission from a drive letter or a path supplied by a client.
- Expose opaque IDs and metadata, not arbitrary filesystem paths.
- Open media only after checking the resolved object remains inside an approved root. Use Windows handle-based checks where possible rather than check-then-open path strings.
- Reject reparse points and any object whose final resolved location is outside the approved root.
- Do not expose app data, credentials, arbitrary drives, or Windows system locations.
- Read-only is the initial capability. Upload, move, rename, folder creation, and deletion require separately designed and tested capabilities.
- Delete, if ever enabled, must move to the Windows Recycle Bin; never fall back to permanent deletion.

## iOS Files and local-storage behavior

A File Provider extension is the appropriate Apple mechanism for exposing remote documents to Files and other apps. Apple's current File Provider documentation describes the replicated extension as system-managed local copies of remote documents (available on iOS 16+). When a user opens a remote item, iOS may materialize its content locally; the system may also manage local working-set content. See [Apple File Provider](https://developer.apple.com/documentation/fileprovider) and [replicated File Provider behavior](https://developer.apple.com/documentation/fileprovider/replicated-file-provider-extension).

Therefore, ComfyGallery can avoid its own persistent media cache by default, but **cannot promise zero persistent iPhone storage when the user enables Files integration and opens/materializes files**. Files integration must be a separate, explicit opt-in. It should enumerate on demand, avoid proactive prefetch/background synchronization where platform behavior permits, and clearly explain that iOS manages downloaded file copies and their eviction. If the user does not enable Files integration, the native gallery remains stream/on-demand and does not keep a persistent media library cache.

## Operational and privacy requirements

- No telemetry, analytics, cloud relay, automatic public exposure, or background library synchronization.
- No persistent thumbnail cache or automatic media copies in the ComfyGallery app itself. Stream requested originals and use bounded in-memory buffers.
- Show the selected interface, active clients, and sharing state in the desktop UI.
- Stop the listener when sharing is disabled or ComfyGallery exits.
- Log security events without secrets, media contents, or unnecessary personal data.

## Release gates

Do not enable live mobile access until all are true:

1. Threat model reviewed against the actual implementation.
2. HTTPS trust flow works in Safari and the native app on a real iPhone, including profile installation, fingerprint verification, certificate rotation, and recovery.
3. Listener binding and shutdown are verified on LAN, Tailscale, and direct hotspot.
4. Pairing, expiry, per-device revocation, and active-stream cancellation are tested.
5. Traversal, reparse-point escape, malformed requests, rate limits, body limits, and origin/CSRF tests pass.
6. Unpaired, expired, and revoked devices cannot enumerate or read media.
7. Files integration's system-managed local materialization is clearly disclosed and tested.
8. Automated tests and a consolidated real-device validation pass are complete.

## Explicit non-goals

No remote desktop, command execution, arbitrary filesystem browser, public hosting, port forwarding, cloud relay, or automatic Tailscale/Windows hotspot configuration.
