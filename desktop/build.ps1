param([string]$OutputDirectory, [string]$CacheDirectory)
$ErrorActionPreference = 'Stop'
$repoRoot = Split-Path -Parent $PSScriptRoot
if (-not $OutputDirectory) { $OutputDirectory = Join-Path $repoRoot 'downloads' }
if (-not $CacheDirectory) { $CacheDirectory = Join-Path $repoRoot 'build/desktop' }
$OutputDirectory = [IO.Path]::GetFullPath($OutputDirectory)
$CacheDirectory = [IO.Path]::GetFullPath($CacheDirectory)
New-Item -ItemType Directory -Path $OutputDirectory,$CacheDirectory -Force | Out-Null
$sdkVersion = '1.0.4370.26'
$sdkHash = '1C0DACAC84B70109B3FD42F90C53A0BA942ABC3A87590D7A4E0CCD86E4A06CF4'
$package = Join-Path $CacheDirectory 'webview2.nupkg'
if (-not (Test-Path -LiteralPath $package)) {
    [Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
    Invoke-WebRequest -UseBasicParsing -Uri "https://api.nuget.org/v3-flatcontainer/microsoft.web.webview2/$sdkVersion/microsoft.web.webview2.$sdkVersion.nupkg" -OutFile $package
}
if ((Get-FileHash -LiteralPath $package -Algorithm SHA256).Hash -ne $sdkHash) { throw 'WebView2 SDK checksum mismatch.' }
Add-Type -AssemblyName System.IO.Compression.FileSystem
Add-Type -AssemblyName System.Drawing
$sdk = Join-Path $CacheDirectory 'sdk'
if (-not (Test-Path -LiteralPath $sdk)) { [IO.Compression.ZipFile]::ExtractToDirectory($package,$sdk) }
$payload = Join-Path $CacheDirectory 'game.zip'
$stream = [IO.File]::Open($payload,[IO.FileMode]::Create)
$zip = New-Object IO.Compression.ZipArchive($stream,[IO.Compression.ZipArchiveMode]::Create)
$files = @((Get-Item -LiteralPath (Join-Path $repoRoot 'index.html')), (Get-Item -LiteralPath (Join-Path $repoRoot 'style.css')))
$files += Get-ChildItem -LiteralPath (Join-Path $repoRoot 'src'),(Join-Path $repoRoot 'assets') -File -Recurse
try {
    foreach ($file in ($files | Sort-Object FullName)) {
        $relative = $file.FullName.Substring($repoRoot.Length + 1).Replace('\','/')
        $entry = $zip.CreateEntry($relative,[IO.Compression.CompressionLevel]::Optimal)
        $entry.LastWriteTime = [DateTimeOffset]::new(2000,1,1,0,0,0,[TimeSpan]::Zero)
        $inputFile = [IO.File]::OpenRead($file.FullName)
        $entryFile = $entry.Open()
        try { $inputFile.CopyTo($entryFile) } finally { $inputFile.Dispose(); $entryFile.Dispose() }
    }
} finally { $zip.Dispose(); $stream.Dispose() }
$payloadHash = (Get-FileHash -LiteralPath $payload -Algorithm SHA256).Hash.ToLowerInvariant()
$buildInfo = Join-Path $CacheDirectory 'BuildInfo.cs'
$buildText = @"
using System.Reflection;
[assembly: AssemblyTitle("Petal & Pixie")]
[assembly: AssemblyProduct("Petal & Pixie")]
[assembly: AssemblyVersion("2.1.0.0")]
[assembly: AssemblyFileVersion("2.1.0.0")]
namespace PetalPixie { internal static class BuildInfo {
internal const string PayloadHash = "$payloadHash";
internal const int FileCount = $($files.Count);
} }
"@
[IO.File]::WriteAllText($buildInfo,$buildText,[Text.UTF8Encoding]::new($false))
# Source-native pixel rose matching the game's SVG icon palette.
$iconPath = Join-Path $CacheDirectory 'petal.ico'
$bitmap = New-Object Drawing.Bitmap(32,32)
$graphics = [Drawing.Graphics]::FromImage($bitmap)
$graphics.Clear([Drawing.Color]::Transparent)
foreach ($pixel in @(
    @(15,13,3,17,'#759469'), @(8,20,8,3,'#759469'), @(17,23,7,3,'#759469'),
    @(10,3,13,12,'#d784a2'), @(7,6,19,7,'#d784a2'), @(11,2,10,3,'#edabc2'),
    @(8,5,14,7,'#edabc2'), @(11,12,10,5,'#edabc2'), @(10,4,5,3,'#f7cbda'),
    @(9,7,3,4,'#f7cbda'), @(14,7,5,4,'#d4a65a')
)) {
    $brush = New-Object Drawing.SolidBrush([Drawing.ColorTranslator]::FromHtml($pixel[4]))
    $graphics.FillRectangle($brush,[int]$pixel[0],[int]$pixel[1],[int]$pixel[2],[int]$pixel[3]); $brush.Dispose()
}
$icon = [Drawing.Icon]::FromHandle($bitmap.GetHicon())
$iconFile = [IO.File]::Create($iconPath)
try { $icon.Save($iconFile) } finally { $iconFile.Dispose(); $icon.Dispose(); $graphics.Dispose(); $bitmap.Dispose() }
$compiler = Join-Path $env:WINDIR 'Microsoft.NET/Framework64/v4.0.30319/csc.exe'
if (-not (Test-Path -LiteralPath $compiler)) { throw '.NET Framework C# compiler is required on Windows.' }
$core = Join-Path $sdk 'lib/net462/Microsoft.Web.WebView2.Core.dll'
$forms = Join-Path $sdk 'lib/net462/Microsoft.Web.WebView2.WinForms.dll'
$loader = Join-Path $sdk 'runtimes/win-x64/native/WebView2Loader.dll'
$exe = Join-Path $OutputDirectory 'Petal-and-Pixie.exe'
$arguments = @('/nologo','/target:winexe','/platform:x64','/optimize+',"/out:$exe",
    "/win32manifest:$(Join-Path $PSScriptRoot 'app.manifest')","/win32icon:$iconPath",
    '/reference:System.dll','/reference:System.Core.dll','/reference:System.Drawing.dll','/reference:System.Windows.Forms.dll',
    '/reference:System.IO.Compression.dll','/reference:System.IO.Compression.FileSystem.dll',
    "/reference:$core","/reference:$forms", "/resource:$core,Petal.Microsoft.Web.WebView2.Core.dll",
    "/resource:$forms,Petal.Microsoft.Web.WebView2.WinForms.dll","/resource:$loader,Petal.WebView2Loader.dll",
    "/resource:$payload,Petal.Payload.zip", "/resource:$(Join-Path $sdk 'LICENSE.txt'),Petal.WebView2-LICENSE.txt",
    "/resource:$(Join-Path $sdk 'NOTICE.txt'),Petal.WebView2-NOTICE.txt",
    (Join-Path $PSScriptRoot 'Program.cs'),$buildInfo)
& $compiler @arguments
if ($LASTEXITCODE -ne 0) { throw "Compilation failed: $LASTEXITCODE" }
$exeHash = (Get-FileHash -LiteralPath $exe -Algorithm SHA256).Hash.ToLowerInvariant()
[IO.File]::WriteAllText((Join-Path $OutputDirectory 'SHA256SUMS.txt'),"$exeHash  Petal-and-Pixie.exe`n",[Text.UTF8Encoding]::new($false))
Write-Output "Built $exe ($((Get-Item -LiteralPath $exe).Length) bytes)"
Write-Output "Payload: $payloadHash; files: $($files.Count)"
