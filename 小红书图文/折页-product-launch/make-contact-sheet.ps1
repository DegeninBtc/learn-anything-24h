$ErrorActionPreference = "Stop"
Add-Type -AssemblyName System.Drawing

$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$thumbWidth = 216
$thumbHeight = 288
$sheet = New-Object System.Drawing.Bitmap 1080, 576

try {
    $graphics = [System.Drawing.Graphics]::FromImage($sheet)
    try {
        $graphics.Clear([System.Drawing.Color]::FromArgb(230, 226, 218))
        $graphics.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
        $graphics.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality

        1..10 | ForEach-Object {
            $image = [System.Drawing.Image]::FromFile((Join-Path $root ("page-{0:D2}.png" -f $_)))
            try {
                $column = ($_ - 1) % 5
                $row = [Math]::Floor(($_ - 1) / 5)
                $graphics.DrawImage(
                    $image,
                    [System.Drawing.Rectangle]::new($column * $thumbWidth, $row * $thumbHeight, $thumbWidth, $thumbHeight)
                )
            }
            finally {
                $image.Dispose()
            }
        }
    }
    finally {
        $graphics.Dispose()
    }

    $sheet.Save((Join-Path $root "contact-sheet.png"), [System.Drawing.Imaging.ImageFormat]::Png)
}
finally {
    $sheet.Dispose()
}
