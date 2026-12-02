param([string]$BrandDirectory)
$ErrorActionPreference = 'Stop'
if (-not $BrandDirectory) { $BrandDirectory = Join-Path (Split-Path -Parent $PSScriptRoot) 'assets/brand' }
Add-Type -AssemblyName System.Drawing
# Packaging conversion only: preserve the supplied artwork and its transparency.
$source = [Drawing.Image]::FromFile((Join-Path $BrandDirectory 'logo.png'))
$frames = New-Object 'Collections.Generic.List[object]'
try {
    foreach ($size in @(16,32,48,64,128,192,256,512)) {
        $bitmap = New-Object Drawing.Bitmap($size,$size,[Drawing.Imaging.PixelFormat]::Format32bppArgb)
        $graphics = [Drawing.Graphics]::FromImage($bitmap)
        $memory = New-Object IO.MemoryStream
        try {
            $graphics.Clear([Drawing.Color]::Transparent)
            $graphics.CompositingMode = [Drawing.Drawing2D.CompositingMode]::SourceCopy
            $graphics.InterpolationMode = [Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
            $graphics.PixelOffsetMode = [Drawing.Drawing2D.PixelOffsetMode]::HighQuality
            $graphics.DrawImage($source,[Drawing.Rectangle]::new(0,0,$size,$size))
            $bitmap.Save($memory,[Drawing.Imaging.ImageFormat]::Png)
            $bytes = $memory.ToArray()
            if ($size -eq 192 -or $size -eq 512) { [IO.File]::WriteAllBytes((Join-Path $BrandDirectory "icon-$size.png"),$bytes) }
            else { $frames.Add(@{Size=$size;Bytes=$bytes}) }
        } finally { $memory.Dispose();$graphics.Dispose();$bitmap.Dispose() }
    }
} finally { $source.Dispose() }
$file = [IO.File]::Create((Join-Path $BrandDirectory 'app.ico'))
$writer = New-Object IO.BinaryWriter($file)
try {
    $writer.Write([UInt16]0);$writer.Write([UInt16]1);$writer.Write([UInt16]$frames.Count)
    $offset = 6 + 16 * $frames.Count
    foreach ($frame in $frames) {
        $dimension = if ($frame.Size -eq 256) {0} else {$frame.Size}
        $writer.Write([byte]$dimension);$writer.Write([byte]$dimension)
        $writer.Write([byte]0);$writer.Write([byte]0);$writer.Write([UInt16]1);$writer.Write([UInt16]32)
        $writer.Write([UInt32]$frame.Bytes.Length);$writer.Write([UInt32]$offset)
        $offset += $frame.Bytes.Length
    }
    foreach ($frame in $frames) { $writer.Write([byte[]]$frame.Bytes) }
} finally { $writer.Dispose();$file.Dispose() }
Write-Output 'Built transparent PNG icons and 16/32/48/64/128/256 px Windows icon.'
