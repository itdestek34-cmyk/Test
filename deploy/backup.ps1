# Otomatik gunluk SQLite yedekleme scripti
# Gorev Zamanlayici (Task Scheduler) ile her gun 02:00'da calistirin
$ROOT = Split-Path -Parent $PSScriptRoot
$source = "$ROOT\backend\target_envanter.db"
$backupDir = "$ROOT\backups"
New-Item -ItemType Directory -Force -Path $backupDir | Out-Null

$ts = Get-Date -Format 'yyyyMMdd_HHmmss'
$dest = "$backupDir\target_envanter_$ts.db"
Copy-Item $source $dest -Force
Write-Host "Yedek olusturuldu: $dest"

# 30 günden eski yedekleri temizle
Get-ChildItem "$backupDir\*.db" |
    Where-Object { $_.LastWriteTime -lt (Get-Date).AddDays(-30) } |
    Remove-Item -Force
Write-Host "30 gunden eski yedekler temizlendi."
