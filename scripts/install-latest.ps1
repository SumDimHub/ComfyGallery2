[CmdletBinding()]
param(
    [ValidateSet('Install', 'Update')]
    [string]$Mode = 'Install'
)

$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
$repository = 'SumDimHub/ComfyGallery2'
$apiUri = "https://api.github.com/repos/$repository/releases/latest"
$tempPath = Join-Path ([System.IO.Path]::GetTempPath()) ("ComfyGallery-" + [guid]::NewGuid().ToString('N') + ".msi")

try {
    [Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12

    Write-Host 'Checking the latest official ComfyGallery release...'
    $release = Invoke-RestMethod -Uri $apiUri -Method Get -Headers @{
        Accept = 'application/vnd.github+json'
        'X-GitHub-Api-Version' = '2022-11-28'
        'User-Agent' = 'ComfyGallery-Windows-Installer'
    }

    if ($release.draft -or $release.prerelease -or [string]::IsNullOrWhiteSpace($release.tag_name)) {
        throw 'GitHub did not return a published stable release.'
    }

    $assets = @($release.assets | Where-Object {
        $_.name -match '^ComfyGallery.*\.msi$'
    })
    if ($assets.Count -ne 1) {
        throw "Expected exactly one ComfyGallery MSI in release $($release.tag_name); found $($assets.Count)."
    }

    $asset = $assets[0]
    if ($asset.size -le 0 -or $asset.size -gt 500MB) {
        throw 'The installer has an invalid or unexpectedly large file size.'
    }

    if ($asset.digest -notmatch '^sha256:[a-fA-F0-9]{64}$') {
        throw 'GitHub did not provide a valid SHA-256 digest for this installer. Nothing was installed.'
    }

    $expectedUrl = "https://github.com/$repository/releases/download/$($release.tag_name)/$($asset.name)"
    if ($asset.browser_download_url -cne $expectedUrl) {
        throw 'The installer download URL did not match the official repository release URL.'
    }

    Write-Host "Downloading $($asset.name)..."
    Invoke-WebRequest -Uri $expectedUrl -OutFile $tempPath -UseBasicParsing

    if ((Get-Item -LiteralPath $tempPath).Length -ne [long]$asset.size) {
        throw 'The downloaded installer size does not match the GitHub release metadata.'
    }

    $actualDigest = (Get-FileHash -LiteralPath $tempPath -Algorithm SHA256).Hash.ToLowerInvariant()
    $expectedDigest = $asset.digest.Substring(7).ToLowerInvariant()
    if ($actualDigest -cne $expectedDigest) {
        throw 'SECURITY CHECK FAILED: installer SHA-256 does not match GitHub release metadata. The installer was not run.'
    }

    Write-Host 'SHA-256 verification passed.'
    Write-Host 'Starting Windows Installer...'
    $quotedPath = '"' + $tempPath + '"'
    $process = Start-Process -FilePath 'msiexec.exe' -ArgumentList @('/i', $quotedPath) -Wait -PassThru
    if ($process.ExitCode -notin @(0, 3010)) {
        throw "Windows Installer failed with exit code $($process.ExitCode)."
    }
    if ($process.ExitCode -eq 3010) {
        Write-Host 'Installation completed. Windows needs to restart to finish applying changes.'
    } else {
        Write-Host 'Installation completed successfully.'
    }
}
catch {
    Write-Error $_
    exit 1
}
finally {
    if (Test-Path -LiteralPath $tempPath) {
        Remove-Item -LiteralPath $tempPath -Force -ErrorAction SilentlyContinue
    }
}
