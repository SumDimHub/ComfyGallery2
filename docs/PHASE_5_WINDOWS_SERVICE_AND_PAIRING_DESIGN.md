# Windows local sharing service and device pairing design

**Status:** design proposal only. This document does not implement or enable a network listener. Mobile implementation remains deferred until the main desktop application is complete.

## 1. Product and security boundary

ComfyGallery remains a Windows desktop application. Optional sharing is a feature owned by the running, interactive desktop process—not a background Windows service.

- Sharing is off by default. No listener, discovery beacon, scheduled task, or auto-start helper exists while it is off.
- The user explicitly starts sharing, chooses one network interface, and chooses the exact media roots to expose.
- The desktop process remains the policy authority for pairing, device identity, capabilities, root allowlists, and revocation.
- Safari, the future SwiftUI app, and a future Files provider use the same service and authorization decisions. No client gets a parallel filesystem path.
- No elevation, Windows service installation, cloud relay, router configuration, port forwarding, remote command execution, or generic filesystem API.
- The initial service is read-only. Write capabilities are separate future work and are not implied by pairing.

## 2. Windows process architecture

### Hosting model

Host the listener inside the already-running ComfyGallery Rust/Tauri process, behind a dedicated Rust module boundary. Do not install a persistent Windows Service. This keeps the listener under the logged-in user's security context, avoids an always-on daemon, and gives the desktop UI direct control of its lifetime.

The service module owns:
- listener lifecycle and selected interface binding;
- TLS certificate loading and rotation;
- pairing transactions and device records;
- authentication/session middleware and capability checks;
- the read-only API router;
- bounded media streaming and cancellation;
- security-event logging with secret redaction.

The gallery's existing library/index layer remains the source of media identity and metadata. The network layer receives opaque media IDs and asks the library layer to resolve them; it must never accept a client path and pass it to filesystem APIs.

### Lifecycle state machine

Disabled -> Configuring -> Listening -> Stopping -> Disabled

- **Disabled:** no socket is bound and no pairing/session endpoint is reachable.
- **Configuring:** validate the selected interface, approved roots, certificate state, and policy. Failure returns to Disabled.
- **Listening:** bind only to the exact selected unicast address and port. Never bind wildcard addresses as a convenience.
- **Stopping:** reject new requests, cancel pairing transactions, close listeners, cancel active streams, and invalidate sessions when the user disables sharing, changes the interface/roots, or exits the app.
- A crash or forced process termination naturally closes the in-process socket. On next launch sharing remains disabled; it does not silently resume.

The desktop UI must show a persistent, unmistakable sharing indicator, selected interface/address, port, approved roots, paired devices, and active connections while listening.

### Network interface selection

Show eligible private interfaces with a human-readable adapter name, address, and interface type. The user chooses one explicitly:
- Home LAN/Wi-Fi;
- an existing Tailscale interface/address, if present and authorized;
- Windows Mobile Hotspot, only after the user has enabled it manually.

Do not infer trust from an interface name or network profile. Tailscale is a transport path, not a substitute for application pairing. Hotspot support depends on the adapter, driver, and Windows configuration; if the interface is unavailable, report that clearly rather than changing Windows networking.

Bind to the selected address only. Revalidate that the address still belongs to the selected interface before starting and handle address changes by stopping and requiring the user to select again. Do not silently move the listener to another adapter. Do not create broad Windows Firewall rules automatically; explain when the existing firewall policy blocks the selected private connection and let the user make any required Windows approval.

## 3. TLS and certificate lifecycle

HTTPS is mandatory on every supported interface. There is no HTTP fallback, browser-warning bypass, or disabled certificate validation.

### Candidate personal-use design

Prototype a per-user local certificate authority (CA) on Windows:
- Generate the CA private key locally and protect it using Windows DPAPI under the current user's account, with restrictive filesystem ACLs on the encrypted key material.
- Keep the CA private key out of the app's ordinary settings, logs, backups, QR codes, and source control.
- Issue a short-lived server leaf certificate with Subject Alternative Names for the exact selected IP address(es) or supported local DNS name(s).
- Export only the public CA certificate in an iOS-installable profile. Never export the CA private key.
- Display the CA SHA-256 fingerprint in the Windows UI and provide a clear out-of-band verification step.
- Rotate the leaf certificate when addresses change; do not silently create a new trusted CA.
- Provide an explicit CA rotation/recovery flow that explains profile removal and reinstallation.

This remains a candidate, not an approved solution. Before shipping, prove on a real iPhone that iOS installs and trusts the profile as expected and that Safari accepts the service. The user must explicitly enable full trust for a manually installed root certificate in iOS settings. Test certificate expiry, rotation, profile removal, and recovery. If this workflow is too fragile, evaluate a different Safari-compatible trust approach rather than weakening TLS.

A native app may additionally pin the expected certificate/public key, but pinning does not replace system trust for Safari and must include a safe rotation strategy.

## 4. Pairing protocol

Pairing is an explicit local approval ceremony. A QR code is a convenience for entering the server address, not a bearer credential.

### Pairing sequence

1. The user enables sharing and selects a network interface and approved read-only roots in the Windows desktop UI.
2. The user chooses **Pair a device**. The desktop creates a short-lived pairing window (initial target: 2 minutes) and displays a QR code containing only the HTTPS origin, API version, and a non-secret pairing transaction locator. It contains no long-lived token, password, or reusable secret.
3. The client opens the pairing page or native pairing screen over validated HTTPS and submits a pairing request with a client-generated random nonce and a display name/type. The server creates a pending transaction bound to that client connection and returns a short human comparison code.
4. The same comparison code is shown on the phone and in a Windows approval dialog alongside client type/name and the selected interface. The user compares the codes and explicitly approves or rejects the request in Windows.
5. Approval is valid only for that pending transaction. The server atomically consumes it, creates a unique device identity, and issues a device credential. Rejected, expired, duplicated, or replayed transactions fail closed.
6. The native client receives its opaque random credential once over TLS and stores it in iOS Keychain. Safari receives a server-managed session cookie (Secure, HttpOnly, SameSite=Strict) and never receives a bearer token in page JavaScript, local storage, or a URL.
7. The desktop UI lists the paired device, client type, creation/last-seen time, expiry, and granted capabilities. The user can revoke it at any time.

The comparison code is only an anti-mistake confirmation aid; it is not a substitute for TLS or desktop approval. Use a cryptographically secure random generator, short expiry, strict attempt limits, and one-time transaction consumption. Do not rely on a six-digit code as the sole authenticator.

### Pairing abuse controls

- Pairing mode is opened only by a local desktop action and closes automatically after its short window.
- Limit pending transactions and attempts per interface and per source; apply a global ceiling to prevent memory exhaustion.
- Do not reveal whether a device name, transaction ID, or credential already exists.
- Bind approval to the exact pending transaction and client nonce; reject replay and concurrent double approval.
- Show enough client information for the owner to distinguish devices, but treat all client-supplied labels as untrusted display text.
- Never auto-approve based on being on the home Wi-Fi, Tailscale, or hotspot.
- Never put credentials in QR codes, URLs, analytics, logs, crash reports, or clipboard by default.

## 5. Device credentials, sessions, and revocation

Each approved device has an independent identity and credential. Revoking one device must not affect another.

- Generate native device credentials with a cryptographically secure random generator (target: 256 bits of entropy).
- Store the native credential only in iOS Keychain. Store only a verifier/hash of the high-entropy credential on Windows; protect the device registry and sensitive metadata with per-user DPAPI and restrictive ACLs.
- Safari uses a random server-side session and a narrowly scoped secure HttpOnly cookie. Rotate the session identifier after pairing and on privilege changes.
- Never put secrets in query strings, URL fragments, referrers, or client-visible error messages.
- Enforce idle expiry and absolute expiry. Proposed initial policy for review: 30-day maximum lifetime, 7-day idle timeout, with explicit re-pairing after expiry. Do not silently extend a device's absolute lifetime forever.
- Check device status and capabilities on every API request. Long-running streams must be cancellable and periodically re-check revocation.
- Revocation immediately invalidates the device credential and all its sessions, terminates active streams, and removes pending transactions for that device.
- Provide **Revoke device** and **Disable all sharing** controls in the desktop UI. Disabling sharing invalidates all sessions and stops the listener.

## 6. Filesystem authorization boundary

The service exposes only media roots the user explicitly selected in the desktop UI. Pairing does not grant access to every configured root automatically; root visibility and capabilities are explicit policy grants.

- Client requests use opaque, unguessable media IDs scoped to the current library configuration. They never submit absolute paths or arbitrary relative paths.
- Resolve IDs through the existing gallery index and re-authorize the resulting item against the current root policy on every request.
- Treat filenames and metadata as untrusted. Reject path separators, traversal segments, device paths, alternate data stream syntax, and unsupported path forms wherever a client-controlled name is accepted.
- Do not trust string-prefix comparisons for containment.
- On Windows, use handle-based validation: open the target without following reparse points, inspect the final resolved path and file identity from the opened handle, verify it remains within the approved root, and reject reparse-point traversal. Keep the validated handle for the read rather than validating one path and reopening it later.
- Validate root identity and target identity at use time to reduce time-of-check/time-of-use races. If robust handle-relative containment cannot be implemented and tested, fail closed for that operation.
- Do not expose junctions, symlinks, mount points, or other reparse points that could escape the approved root.
- No access to app configuration, credential stores, Windows profile folders, system directories, arbitrary drives, or files outside approved roots.
- Never execute workflow metadata, embedded scripts, or external commands from media files.

## 7. API and resource limits

Use the read-only /api/v1 contract. Apply authentication and capability checks before library enumeration or file access.

The implementation must define conservative, testable limits for:
- request/header size and JSON body size;
- maximum page size and cursor lifetime;
- filename and metadata lengths;
- pairing attempts and pending transactions;
- per-device and per-IP request rates;
- concurrent streams and total in-flight bytes;
- stream idle timeout, maximum duration, and byte-range count/size;
- image/video metadata parser time and memory;
- thumbnail dimensions, decode concurrency, and in-memory cache budget.

Stream large originals from validated file handles; never load entire videos into memory. Do not create persistent thumbnail or media temp files. Return generic errors that do not disclose local paths or whether an unauthorized file exists.

## 8. Desktop controls and user experience

The Windows UI must make security state understandable without exposing secrets:
- Sharing toggle, off by default.
- Explicit interface selector with adapter name/address and a clear unsupported state.
- Explicit approved-root picker and per-device root visibility.
- Pair-device action with short countdown and pending request approval/rejection.
- Paired-device list with last seen, expiry, client type, read-only capability summary, and revoke action.
- Active connection count and a clear stop-sharing action.
- Certificate status, fingerprint, expiry, and rotation/recovery guidance.
- Clear warnings that the selected private network must be trusted and that hotspot availability depends on hardware/driver support.

Do not show the full device credential after initial issuance. Do not display raw tokens in diagnostics.

## 9. Failure behavior

Fail closed:
- invalid/missing/expired/revoked credential -> no library access;
- unapproved or expired pairing transaction -> no session;
- invalid TLS state or certificate mismatch -> do not start sharing;
- selected interface disappears or changes address -> stop listener;
- root containment/reparse validation fails -> deny that item;
- resource limits exceeded -> reject or terminate the request without destabilizing the gallery;
- app exits or sharing is disabled -> close listener, cancel streams, invalidate sessions.

## 10. Required validation before implementation is enabled

- Unit tests for pairing expiry, single-use consumption, replay, concurrent approval, rate limiting, device isolation, session rotation, and revocation.
- Integration tests for exact-address binding, no wildcard listener, disabled-by-default behavior, shutdown, interface loss, and firewall-blocked behavior.
- Windows filesystem tests using junctions, symlinks, reparse points, alternate data streams, long paths, Unicode filenames, renamed/replaced files, and race attempts.
- API tests for unauthenticated enumeration, opaque-ID authorization, malformed ranges, oversized requests, pagination abuse, concurrent stream caps, and stream cancellation after revocation.
- TLS tests for invalid/expired certificates, wrong host/IP SAN, certificate rotation, and no HTTP downgrade.
- Real iPhone validation of certificate installation/trust and Safari pairing. A successful native-app TLS test alone is insufficient.
- Threat-model review and dependency/security audit before release.

**Sequencing note:** keep this as architecture/design work while desktop features are being completed. Do not begin the live Windows sharing service, Safari client, SwiftUI client, or Files provider until the main desktop milestone is complete and this design has been reviewed against the actual implementation plan.
