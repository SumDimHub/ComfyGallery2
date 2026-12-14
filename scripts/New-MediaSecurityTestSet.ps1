[CmdletBinding()]
param(
    [string]$OutputDirectory = (Join-Path $env:USERPROFILE 'Desktop\ComfyGallery-MediaSecurityTests')
)

$ErrorActionPreference = 'Stop'

if (Test-Path -LiteralPath $OutputDirectory) {
    throw "Output directory already exists. Choose a new path or remove it yourself first: $OutputDirectory"
}

New-Item -ItemType Directory -Path $OutputDirectory | Out-Null

# Empty files exercise extension filtering without invoking a decoder.
foreach ($name in @('empty.png', 'empty.jpg', 'empty.mp4', 'empty.webm')) {
    [System.IO.File]::WriteAllBytes((Join-Path $OutputDirectory $name), [byte[]]@())
}

# Harmless text payloads with media extensions.
$textPayload = [System.Text.Encoding]::UTF8.GetBytes('ComfyGallery benign media-import test file. This is not media.')
foreach ($name in @('not-really-an-image.png', 'not-really-a-video.mp4')) {
    [System.IO.File]::WriteAllBytes((Join-Path $OutputDirectory $name), $textPayload)
}

# A valid, tiny PNG, plus a double-extension filename.
$pngBase64 = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/lS8AAAAASUVORK5CYII='
$validPng = [Convert]::FromBase64String($pngBase64)
[System.IO.File]::WriteAllBytes((Join-Path $OutputDirectory 'valid-1x1.png'), $validPng)
[System.IO.File]::WriteAllBytes((Join-Path $OutputDirectory 'photo.png.exe'), $validPng)

# A PNG signature followed by an incomplete chunk header; intentionally not decodable.
$truncatedPng = [byte[]](
    0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A,
    0x00, 0x00, 0x00, 0x0A, 0x74, 0x45
)
[System.IO.File]::WriteAllBytes((Join-Path $OutputDirectory 'truncated.png'), $truncatedPng)

# Unsupported active content is represented as plain text only.
$svgText = '<svg xmlns="http://www.w3.org/2000/svg"><text>Benign unsupported-format test</text></svg>'
[System.IO.File]::WriteAllText((Join-Path $OutputDirectory 'unsupported.svg'), $svgText, [System.Text.Encoding]::UTF8)

$os = Get-CimInstance Win32_OperatingSystem
$runtimeVersion = 'Not found in registry'
$registryRoots = @(
    'HKLM:\SOFTWARE\Microsoft\EdgeUpdate\Clients',
    'HKLM:\SOFTWARE\WOW6432Node\Microsoft\EdgeUpdate\Clients'
)
foreach ($root in $registryRoots) {
    if (Test-Path $root) {
        foreach ($key in Get-ChildItem $root -ErrorAction SilentlyContinue) {
            $item = Get-ItemProperty $key.PSPath -ErrorAction SilentlyContinue
            if ($item.name -like '*WebView2 Runtime*' -and $item.pv) {
                $runtimeVersion = [string]$item.pv
                break
            }
        }
    }
    if ($runtimeVersion -ne 'Not found in registry') { break }
}

$gpuNames = (Get-CimInstance Win32_VideoController | Select-Object -ExpandProperty Name) -join '; '
$report = @(
    'ComfyGallery media security test environment'
    "Date: $(Get-Date -Format o)"
    "Windows: $($os.Caption) $($os.Version) (build $($os.BuildNumber))"
    "WebView2 Runtime: $runtimeVersion"
    "GPU: $gpuNames"
    "Test folder: $OutputDirectory"
    ''
    'This script created benign test files only. It did not launch ComfyGallery, open media, change system settings, or require administrator rights.'
)
[System.IO.File]::WriteAllLines((Join-Path $OutputDirectory 'environment-report.txt'), $report, [System.Text.Encoding]::UTF8)

Write-Host "Created benign test files in: $OutputDirectory" -ForegroundColor Green
Write-Host "Environment report: $(Join-Path $OutputDirectory 'environment-report.txt')"
Write-Host 'Next: open ComfyGallery and import this folder as a disposable test gallery.'
