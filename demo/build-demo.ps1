# Rebuilds the demo site from the current app\ files, with sample data and in-memory storage.
# Usage: powershell -ExecutionPolicy Bypass -File demo\build-demo.ps1
# The demo is a separate copy: it never reads or writes the real app's saved data.
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$app = Join-Path $root 'app'
$dest = $PSScriptRoot
$utf8 = New-Object System.Text.UTF8Encoding($false)

# Copy the app's files (pages, styles, scripts, themes) into demo\.
Copy-Item (Join-Path $app '*') $dest -Recurse -Force
New-Item -ItemType Directory -Force -Path (Join-Path $dest 'js') | Out-Null
Copy-Item (Join-Path $root 'js\theme.js') (Join-Path $dest 'js\theme.js') -Force

# Pages reference ../js/theme.js; flatten that path in the copy, and load demo.js before anything else.
foreach ($h in Get-ChildItem $dest -Filter *.html) {
    $t = [IO.File]::ReadAllText($h.FullName)
    $t = $t.Replace('../js/theme.js', 'js/theme.js')
    $t = $t -replace '(?i)<head>', "<head>`n<script src=`"demo.js`"></script>"
    $t = $t -replace '(?i)<title>', '<title>Demo: '
    [IO.File]::WriteAllText($h.FullName, $t, $utf8)
}

Write-Output "demo: $(Join-Path $dest 'index.html')"
