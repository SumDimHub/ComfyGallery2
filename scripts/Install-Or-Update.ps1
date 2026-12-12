$ErrorActionPreference = 'Stop'
$api = 'https://api.github.com/repos/DimmSum88/ComfyGallery2/releases/latest'
Write-Host 'Checking the latest ComfyGallery 2 release...' -ForegroundColor Cyan
$release = Invoke-RestMethod -Uri $api -Headers @{ 'Accept' = 'application/vnd.github+json'; 'User-Agent' = 'ComfyGallery-Installer' }
$asset = $release.assets | Where-Object { $_.name -match '\.msi$' } | Select-Object -First 1
if (-not $asset) { throw 'No Windows installer is available in the latest release yet. Visit https://github.com/DimmSum88/ComfyGallery2/releases' }
$file = Join-Path $env:TEMP $asset.name
Invoke-WebRequest -Uri $asset.browser_download_url -OutFile $file
Write-Host 'Starting Windows Installer...' -ForegroundColor Green
Start-Process msiexec.exe -ArgumentList @('/i', $file) -Wait
Remove-Item $file -Force -ErrorAction SilentlyContinue
