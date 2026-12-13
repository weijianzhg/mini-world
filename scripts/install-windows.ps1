# Install the offline build for the current user, without a background server.
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$build = Join-Path $root 'outputs\Mini World.html'
if (-not (Test-Path -LiteralPath $build)) { throw 'Run npm run portable first.' }
$edge = @(${env:ProgramFiles(x86)}, $env:ProgramFiles, $env:LOCALAPPDATA) |
    ForEach-Object { Join-Path $_ 'Microsoft\Edge\Application\msedge.exe' } |
    Where-Object { Test-Path -LiteralPath $_ } | Select-Object -First 1
if (-not $edge) { throw 'Microsoft Edge was not found. Open outputs\Mini World.html directly.' }
$folder = Join-Path $env:LOCALAPPDATA 'Mini World'
$target = Join-Path $folder 'Mini World.html'
$icon = Join-Path $folder 'mini-world.ico'
$linkPath = Join-Path ([Environment]::GetFolderPath('Desktop')) 'Mini World.lnk'
$link = (New-Object -ComObject WScript.Shell).CreateShortcut($linkPath)
$url = ([Uri]::new($target)).AbsoluteUri
if ((Test-Path -LiteralPath $linkPath) -and $link.Arguments -ne "--app=$url") {
    throw "A different shortcut already exists at $linkPath."
}
New-Item -ItemType Directory -Force -Path $folder | Out-Null
Copy-Item -LiteralPath $build -Destination $target
Copy-Item -LiteralPath (Join-Path $root 'public\mini-world.ico') -Destination $icon
$link.TargetPath = $edge
$link.Arguments = "--app=$url"
$link.WorkingDirectory = $folder
$link.IconLocation = "$icon,0"
$link.Description = 'Explore Mini World offline'
$link.Save()
Write-Output "Installed $target"
Write-Output "Shortcut $linkPath"
