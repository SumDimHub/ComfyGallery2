# Media import security test plan

This checklist supplements the automated tests in \`tests/png-metadata.security.test.mjs\`.

## What CI covers

The automated suite exercises the active browser-side import helpers in \`utils/fileHelpers.ts\`. It verifies the configured filename-extension allowlists and tests PNG metadata parsing against invalid signatures, truncated chunks, malformed JSON, malformed compressed text, unsupported compression methods, per-chunk and cumulative metadata limits, decompression limits, and data after the PNG \`IEND\` marker.

These tests do **not** decode images or videos. They do not exercise the WebView2 media decoder, GPU decoding, thumbnails, playback, or the complete React import workflow.

## Generate a safe Windows test folder

The repository includes \`scripts/New-MediaSecurityTestSet.ps1\`. Review the script before running it. It creates a new folder on the Desktop containing only benign fixtures: zero-byte files, plain text with media extensions, a tiny PNG, a double-extension filename, an unsupported SVG text file, and a truncated PNG.

From the repository folder, run this in PowerShell:

\`\`\`powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\New-MediaSecurityTestSet.ps1
\`\`\`

The execution-policy override applies only to that PowerShell process. The script does not download files, launch the app, modify system settings, or require administrator rights. It refuses to overwrite an existing output folder. You can choose a different location:

\`\`\`powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\New-MediaSecurityTestSet.ps1 -OutputDirectory "$env:USERPROFILE\Desktop\ComfyGallery-MediaSecurityTests-2"
\`\`\`

It also writes \`environment-report.txt\` with the Windows build, detected WebView2 Runtime version, and GPU name.

## Safe Windows/WebView2 manual checks

Use only benign test files you create yourself. Do not download or execute malware samples.

1. Start ComfyGallery and open a disposable test folder.
2. Import the generated \`ComfyGallery-MediaSecurityTests\` folder.
3. Confirm unsupported extensions and double-extension files are skipped.
4. Confirm invalid/empty media files do not crash the app and the UI remains responsive.
5. Open and close any cards created for invalid image/video files. Confirm failed previews or playback fail gracefully and do not leave an unresponsive window.
6. Repeat with a few ordinary, known-good PNG/JPEG/WebP images and MP4/WebM videos to confirm normal viewing still works.
7. Watch Task Manager while importing and removing the test gallery. Note approximate peak memory and whether memory returns toward baseline after closing the gallery; some WebView2 and OS caching is normal.
8. If the app crashes, note the exact filename and time. Do not repeatedly open a file that causes a crash.

## Record results

Keep the generated \`environment-report.txt\`. Also record the ComfyGallery version/commit, whether the app remained responsive, any visible errors, and approximate peak memory. If a failure occurs, report the filename and reproduction steps. Do not send private files or sensitive gallery content.

## Interpretation

A successful manual run is useful compatibility and robustness evidence, not proof that WebView2 has no decoder vulnerabilities. Keep Windows, WebView2 Runtime, GPU drivers, and app dependencies updated. If a benign malformed file crashes the app or causes repeatable unbounded resource use, preserve the reproducer and report it privately to the maintainers.
