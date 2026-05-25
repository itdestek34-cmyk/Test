# Windows Service olarak Backend + Frontend kurar (NSSM gerektirir)
# Once NSSM'i indirin: https://nssm.cc/download
# nssm.exe'yi C:\nssm\ altina cikartin veya PATH'e ekleyin
#
# Yonetici olarak calistirin:
#   .\deploy\install-services.ps1

$ErrorActionPreference = "Stop"
$ROOT = Split-Path -Parent $PSScriptRoot

# NSSM yolunu bul
$nssm = ""
if (Get-Command nssm -ErrorAction SilentlyContinue) {
    $nssm = "nssm"
} elseif (Test-Path "C:\nssm\win64\nssm.exe") {
    $nssm = "C:\nssm\win64\nssm.exe"
} elseif (Test-Path "C:\nssm\nssm.exe") {
    $nssm = "C:\nssm\nssm.exe"
} else {
    Write-Host "HATA: nssm.exe bulunamadi." -ForegroundColor Red
    Write-Host "https://nssm.cc/download adresinden indirin ve C:\nssm\ altina cikartin." -ForegroundColor Yellow
    exit 1
}

Write-Host "NSSM bulundu: $nssm" -ForegroundColor Green

# Eski servisleri kaldır (varsa)
& $nssm stop TargetEnvanterBackend 2>$null
& $nssm remove TargetEnvanterBackend confirm 2>$null
& $nssm stop TargetEnvanterFrontend 2>$null
& $nssm remove TargetEnvanterFrontend confirm 2>$null

# Backend service
Write-Host "`nBackend servisi kuruluyor..." -ForegroundColor Cyan
$pythonExe = "$ROOT\backend\venv\Scripts\python.exe"
& $nssm install TargetEnvanterBackend $pythonExe "-m uvicorn server:app --host 0.0.0.0 --port 8001"
& $nssm set TargetEnvanterBackend AppDirectory "$ROOT\backend"
& $nssm set TargetEnvanterBackend DisplayName "Target Envanter - Backend"
& $nssm set TargetEnvanterBackend Description "Target Envanter Sistemi FastAPI backend (port 8001)"
& $nssm set TargetEnvanterBackend Start SERVICE_AUTO_START
& $nssm set TargetEnvanterBackend AppStdout "$ROOT\backend\logs\backend.log"
& $nssm set TargetEnvanterBackend AppStderr "$ROOT\backend\logs\backend.err.log"
New-Item -ItemType Directory -Force -Path "$ROOT\backend\logs" | Out-Null

# Frontend service (serve)
Write-Host "Frontend servisi kuruluyor..." -ForegroundColor Cyan
$serveCmd = (Get-Command serve -ErrorAction SilentlyContinue).Source
if (-not $serveCmd) {
    # yarn global bin'i dene
    $yarnBin = (yarn global bin).Trim()
    $serveCmd = "$yarnBin\serve.cmd"
}
& $nssm install TargetEnvanterFrontend $serveCmd "-s build -l 3000"
& $nssm set TargetEnvanterFrontend AppDirectory "$ROOT\frontend"
& $nssm set TargetEnvanterFrontend DisplayName "Target Envanter - Frontend"
& $nssm set TargetEnvanterFrontend Description "Target Envanter Sistemi React frontend (port 3000)"
& $nssm set TargetEnvanterFrontend Start SERVICE_AUTO_START
& $nssm set TargetEnvanterFrontend AppStdout "$ROOT\frontend\logs\frontend.log"
& $nssm set TargetEnvanterFrontend AppStderr "$ROOT\frontend\logs\frontend.err.log"
New-Item -ItemType Directory -Force -Path "$ROOT\frontend\logs" | Out-Null

# Servisleri başlat
Write-Host "`nServisler baslatiliyor..." -ForegroundColor Cyan
& $nssm start TargetEnvanterBackend
Start-Sleep -Seconds 2
& $nssm start TargetEnvanterFrontend

# Firewall
Write-Host "`nFirewall kurali ekleniyor..." -ForegroundColor Cyan
New-NetFirewallRule -DisplayName "Target Envanter Backend (8001)" -Direction Inbound -Protocol TCP -LocalPort 8001 -Action Allow -Profile Private,Domain -ErrorAction SilentlyContinue | Out-Null
New-NetFirewallRule -DisplayName "Target Envanter Frontend (3000)" -Direction Inbound -Protocol TCP -LocalPort 3000 -Action Allow -Profile Private,Domain -ErrorAction SilentlyContinue | Out-Null

Write-Host "`n================================================" -ForegroundColor Green
Write-Host " SERVISLER KURULDU VE BASLATILDI" -ForegroundColor Green
Write-Host "================================================" -ForegroundColor Green
Write-Host ""
Write-Host "Tarayicidan erisim:" -ForegroundColor Yellow
Write-Host "  http://localhost:3000" -ForegroundColor White
Write-Host "  http://$(hostname):3000  (ag uzerinden)" -ForegroundColor White
Write-Host ""
Write-Host "Servis yonetimi:" -ForegroundColor Yellow
Write-Host "  services.msc                            -> GUI" -ForegroundColor White
Write-Host "  sc query TargetEnvanterBackend          -> Durum" -ForegroundColor White
Write-Host "  sc stop  TargetEnvanterBackend          -> Durdur" -ForegroundColor White
Write-Host "  sc start TargetEnvanterBackend          -> Baslat" -ForegroundColor White
Write-Host ""
Write-Host "Log dosyalari:" -ForegroundColor Yellow
Write-Host "  $ROOT\backend\logs\backend.log" -ForegroundColor White
Write-Host "  $ROOT\frontend\logs\frontend.log" -ForegroundColor White
