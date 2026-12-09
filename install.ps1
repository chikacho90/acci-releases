# Acci for Windows installer (alpha). Run in PowerShell:
#   irm https://raw.githubusercontent.com/chikacho90/acci-releases/main/install.ps1 | iex
# Downloads the newest win-v* release of github.com/chikacho90/acci-releases (copied there by site/publish.mjs), installs it for this user into
# %LOCALAPPDATA%\Programs\Acci (no admin rights), adds a Start menu shortcut and starts it. Running it again updates.
# The app then updates itself from the same place. Uninstall: quit Acci from the tray icon, delete that folder and
# %APPDATA%\acci, and the Start menu shortcut "Acci".
$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
$feed = 'https://api.github.com/repos/chikacho90/acci-releases/releases?per_page=30'
if (-not [Environment]::Is64BitOperatingSystem) { throw 'Acci needs 64-bit Windows 10 (2004) or 11.' }

Write-Host 'Acci: looking for the newest version...'
$rels = Invoke-RestMethod -Uri $feed -Headers @{ 'User-Agent' = 'acci-install' }
$best = $null; $bestV = $null
foreach ($r in $rels) {
  if ($r.draft -or -not $r.tag_name.StartsWith('win-v')) { continue }
  $v = $null
  if (-not [Version]::TryParse($r.tag_name.Substring(5), [ref]$v)) { continue }
  if ($null -eq $bestV -or $v -gt $bestV) { $best = $r; $bestV = $v }
}
if ($null -eq $best) { throw "No Windows release in $feed" }
$ver = $bestV.ToString()
$asset = $best.assets | Where-Object { $_.name -eq "acci-$ver-win-x64.zip" } | Select-Object -First 1
if ($null -eq $asset) { throw "Release $ver has no acci-$ver-win-x64.zip" }

$tmp = Join-Path $env:TEMP "acci-install-$ver"
if (Test-Path $tmp) { Remove-Item $tmp -Recurse -Force }
New-Item -ItemType Directory -Force -Path $tmp | Out-Null
$zip = Join-Path $tmp 'acci.zip'
Write-Host "Acci: downloading $ver ($([math]::Round($asset.size / 1MB)) MB)..."
Invoke-WebRequest -Uri $asset.browser_download_url -OutFile $zip -UseBasicParsing
$src = Join-Path $tmp 'acci'
Expand-Archive -Path $zip -DestinationPath $src -Force
if (-not (Test-Path (Join-Path $src 'acci.exe'))) { throw 'The download has no acci.exe' }

$to = Join-Path $env:LOCALAPPDATA 'Programs\Acci'
$exe = Join-Path $to 'acci.exe'
if (Test-Path $exe) {
  Write-Host 'Acci: closing the running copy...'
  try { & $exe --quit } catch { }
  Start-Sleep -Milliseconds 800
  foreach ($p in Get-Process acci -ErrorAction SilentlyContinue) {
    if ($p.Path -and $p.Path -like "$to*") { if (-not $p.WaitForExit(5000)) { Stop-Process -Id $p.Id -Force } }
  }
}
New-Item -ItemType Directory -Force -Path $to | Out-Null
& robocopy $src $to /MIR /R:3 /W:1 /NFL /NDL /NJH /NJS /NP | Out-Null
if ($LASTEXITCODE -ge 8) { throw "Copy failed (robocopy $LASTEXITCODE)" }
Get-ChildItem -Path $to -Recurse -File | Unblock-File -ErrorAction SilentlyContinue

$lnk = Join-Path ([Environment]::GetFolderPath('Programs')) 'Acci.lnk'
$sh = New-Object -ComObject WScript.Shell
$s = $sh.CreateShortcut($lnk)
$s.TargetPath = $exe
$s.WorkingDirectory = $to
$s.IconLocation = "$exe,0"
$s.Description = 'Acci'
$s.Save()
Remove-Item $tmp -Recurse -Force -ErrorAction SilentlyContinue

Start-Process -FilePath $exe
Write-Host ''
Write-Host "Acci $ver is installed. Open it with Alt+Space." -ForegroundColor Green
Write-Host 'It lives in the notification area (tray) and updates itself.'
