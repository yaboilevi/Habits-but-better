# Rebuilds the packages from the current app\ files.
# Usage: powershell -ExecutionPolicy Bypass -File desktop\build.ps1 [-Target web|desktop|mobile|all]
#   web      -> dist\web (PWA: manifest, service worker, icons)
#   desktop  -> desktop\www + dist\desktop (Electron portable exe)
#   mobile   -> mobile-app\www (Capacitor input; then runs 'npx cap sync' if installed)
#   all      -> web + desktop (mobile is not included; run it explicitly)
#
# PWA icons: the PNG files are NOT in the repo yet. Supply these in pwa\ and the
# build copies them into dist\web automatically (the manifest and apple-touch-icon
# link already point at them, so until they exist the browser reports missing icons):
#   pwa\icon-192.png            192x192, purpose "any"
#   pwa\icon-512.png            512x512, purpose "any"
#   pwa\icon-maskable-512.png   512x512, purpose "maskable" (keep the logo inside the centre 80%)
#   pwa\apple-touch-icon.png    180x180, iOS home screen icon
param([ValidateSet('web', 'desktop', 'mobile', 'all')][string]$Target = 'all')

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$app = Join-Path $root 'app'
$pwa = Join-Path $root 'pwa'
$utf8 = New-Object System.Text.UTF8Encoding($false)
$build = [DateTimeOffset]::UtcNow.ToUnixTimeSeconds().ToString()

function Copy-App([string]$dest, [bool]$withPwa) {
    if (Test-Path $dest) { Remove-Item -Recurse -Force $dest }
    New-Item -ItemType Directory -Force -Path $dest, (Join-Path $dest 'js') | Out-Null
    Copy-Item (Join-Path $app '*') $dest -Recurse
    # app pages reference ../js/theme.js; flatten that path in the copy
    Copy-Item (Join-Path $root 'js\theme.js') (Join-Path $dest 'js\theme.js')
    foreach ($h in Get-ChildItem $dest -Filter *.html) {
        $t = [IO.File]::ReadAllText($h.FullName)
        $t = $t.Replace('../js/theme.js', 'js/theme.js')
        if ($withPwa) {
            $t = $t.Replace('</head>', '<link rel="manifest" href="manifest.webmanifest"><link rel="icon" href="icon.svg"><link rel="apple-touch-icon" href="apple-touch-icon.png"></head>')
            $t = $t.Replace('</body>', "<script>if('serviceWorker' in navigator){navigator.serviceWorker.register('sw.js');}</script></body>")
        }
        [IO.File]::WriteAllText($h.FullName, $t, $utf8)
    }
    if ($withPwa) {
        Copy-Item (Join-Path $pwa 'manifest.webmanifest'), (Join-Path $pwa 'icon.svg') $dest
        # PNG icons are optional until supplied; copy whichever exist.
        Get-ChildItem $pwa -Filter *.png -File | Copy-Item -Destination $dest
        $shell = @(Get-ChildItem $dest -File -Recurse | Where-Object { $_.Extension -in '.html', '.css', '.js', '.svg', '.webmanifest' -and $_.Name -ne 'sw.js' } |
            ForEach-Object { './' + ($_.FullName.Substring($dest.Length + 1) -replace '\\', '/') })
        $shell += './'
        $shellJson = ConvertTo-Json -InputObject $shell -Compress
        $sw = [IO.File]::ReadAllText((Join-Path $pwa 'sw.js')).Replace('__BUILD__', $build).Replace('__SHELL__', $shellJson)
        [IO.File]::WriteAllText((Join-Path $dest 'sw.js'), $sw, $utf8)
    }
}

if ($Target -in 'web', 'all') {
    Copy-App (Join-Path $root 'dist\web') $true
    Write-Output "web: $(Join-Path $root 'dist\web\index.html')"
}
if ($Target -eq 'mobile') {
    # Same copy steps as the desktop build; Capacitor serves mobile-app\www.
    Copy-App (Join-Path $root 'mobile-app\www') $false
    $mobileDir = Join-Path $root 'mobile-app'
    if (Test-Path (Join-Path $mobileDir 'node_modules\@capacitor\cli')) {
        Push-Location $mobileDir
        try {
            & npx cap sync
            if ($LASTEXITCODE -ne 0) { throw "cap sync failed (exit $LASTEXITCODE)" }
        } finally { Pop-Location }
    } else {
        Write-Output 'mobile: skipped cap sync (run npm install in mobile-app first)'
    }
    Write-Output "mobile: $(Join-Path $mobileDir 'www')"
}
if ($Target -in 'desktop', 'all') {
    Copy-App (Join-Path $PSScriptRoot 'www') $false
    # Build outside OneDrive (its file sync locks the output folder), then copy the exe back.
    $out = Join-Path $env:LOCALAPPDATA "HabitsButBetter\build"
    Push-Location $PSScriptRoot
    try {
        & npx electron-builder --win portable "--config.directories.output=$out"
        if ($LASTEXITCODE -ne 0) { throw "electron-builder failed (exit $LASTEXITCODE)" }
    } finally { Pop-Location }
    New-Item -ItemType Directory -Force -Path (Join-Path $root "dist\desktop") | Out-Null
    Copy-Item (Join-Path $out "*.exe") (Join-Path $root "dist\desktop") -Force
    Write-Output "desktop: $(Join-Path $root 'dist\desktop')"
}
