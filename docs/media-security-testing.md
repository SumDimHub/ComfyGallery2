# Media import security test plan

This checklist supplements the automated tests in `tests/png-metadata.security.test.mjs`.

## What CI covers

The automated suite exercises the active browser-side import helpers in `utils/fileHelpers.ts`. It verifies the configured filename-extension allowlists and tests PNG metadata parsing against invalid signatures, truncated chunks, malformed JSON, malformed compressed text, unsupported compression methods, per-chunk and cumulative metadata limits, decompression limits, and data after the PNG `IEND` marker.

These tests do **not** decode images or videos. They do not exercise the WebView2 media decoder, GPU decoding, thumbnails, playback, or the complete React import workflow.

## Safe Windows/WebView2 manual checks

Use only benign test files you create yourself. Do not download or execute malware samples.

1. Start the Windows app and open a disposable test folder.
2. Include zero-byte files named `empty.png`, `empty.jpg`, `empty.mp4`, and `empty.webm`.
3. Include small plain-text files renamed to `not-really-an-image.png` and `not-really-a-video.mp4`.
4. Include a valid small PNG renamed to `photo.png.exe`, plus an unsupported `.svg` file.
5. Include a deliberately truncated PNG (the automated fixture creates a valid PNG signature followed by an incomplete chunk header).
6. Import the folder. Confirm unsupported extensions are skipped, accepted extensions do not crash the app when their contents are invalid, and the UI remains responsive.
7. Open and close any cards created for invalid image/video files. Confirm failed previews or playback fail gracefully and do not leave an unresponsive window.
8. Repeat with a few ordinary, known-good PNG/JPEG/WebP images and MP4/WebM videos to confirm normal viewing still works.
9. Watch Task Manager while importing and removing the test gallery. Look for unbounded memory growth or a process crash; note that some memory may remain cached by WebView2 and the operating system.

## Record results

For each run, record the Windows version, app version/commit, WebView2 Runtime version if available, file types tested, whether the app remained responsive, any console or application errors, and approximate peak memory. Keep the test folder disposable and remove it after the run.

## Interpretation

A successful manual run is useful compatibility and robustness evidence, not proof that WebView2 has no decoder vulnerabilities. Keep Windows, WebView2 Runtime, GPU drivers, and app dependencies updated. If a malformed file crashes the app or causes repeatable unbounded resource use, preserve the benign reproducer and report it privately to the maintainers.
