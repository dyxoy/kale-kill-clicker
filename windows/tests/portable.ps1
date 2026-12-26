# Lance l'exe portable comme un double-clic, attend sa fenêtre, photographie l'écran, puis la ferme.
$ErrorActionPreference = 'Stop'
$titre = 'Arham Clicker'
Start-Process (Join-Path $PSScriptRoot '..\dist\ARHAM-CLICKER.exe')
$fenetre = $null
foreach ($s in 1..90) {
  Start-Sleep 1
  $fenetre = Get-Process | Where-Object { $_.MainWindowTitle -eq $titre } | Select-Object -First 1
  if ($fenetre) { break }
}
if (-not $fenetre) { throw "La fenêtre n'est jamais apparue." }
Start-Sleep 5

Add-Type -AssemblyName System.Windows.Forms, System.Drawing
$ecran = [System.Windows.Forms.Screen]::PrimaryScreen.Bounds
$image = New-Object System.Drawing.Bitmap $ecran.Width, $ecran.Height
[System.Drawing.Graphics]::FromImage($image).CopyFromScreen($ecran.Location, [System.Drawing.Point]::Empty, $ecran.Size)
$captures = New-Item -ItemType Directory -Force (Join-Path $PSScriptRoot '..\captures')
$image.Save((Join-Path $captures '6-portable.png'))
"Fenêtre ouverte en $s s sur $((Get-CimInstance Win32_OperatingSystem).Caption), écran $($ecran.Width) x $($ecran.Height)."

$fenetre.CloseMainWindow() | Out-Null
Start-Sleep 5
if (Get-Process | Where-Object { $_.MainWindowTitle -eq $titre }) { throw 'La fenêtre ne se ferme pas.' }
'Fenêtre refermée.'
