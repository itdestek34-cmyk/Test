# Target Envanter Sistemi - Windows On-Premise Otomatik Kurulum Script'i
# Yönetici olarak PowerShell'de çalıştırın:
#   Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
#   .\deploy\windows-setup.ps1

$ErrorActionPreference = "Stop"
Write-Host "================================================" -ForegroundColor Cyan
Write-Host " Target Envanter Sistemi - Windows Kurulum" -ForegroundColor Cyan
Write-Host "================================================`n" -ForegroundColor Cyan

# Proje kök dizini (script bulunduğu klasörün üstü)
$ROOT = Split-Path -Parent $PSScriptRoot
Write-Host "Proje dizini: $ROOT" -ForegroundColor Yellow

# 1) Python kontrolü
Write-Host "`n[1/6] Python kontrol ediliyor..." -ForegroundColor Green
try {
    $pv = python --version 2>&1
    Write-Host "  OK: $pv"
} catch {
    Write-Host "  HATA: Python yuklu degil. https://www.python.org/downloads/ adresinden Python 3.11+ yukleyin." -ForegroundColor Red
    Write-Host "  Kurulumda 'Add Python to PATH' isaretleyin." -ForegroundColor Red
    exit 1
}

# 2) Node.js kontrolü
Write-Host "`n[2/6] Node.js & Yarn kontrol ediliyor..." -ForegroundColor Green
try {
    $nv = node --version 2>&1
    Write-Host "  OK: Node $nv"
} catch {
    Write-Host "  HATA: Node.js yuklu degil. https://nodejs.org/ (LTS) yukleyin." -ForegroundColor Red
    exit 1
}

try {
    $yv = yarn --version 2>&1
    Write-Host "  OK: Yarn $yv"
} catch {
    Write-Host "  Yarn yukleniyor..." -ForegroundColor Yellow
    npm install -g yarn
}

# 3) Backend - virtualenv & pip
Write-Host "`n[3/6] Backend bagimliliklari yukleniyor..." -ForegroundColor Green
Push-Location "$ROOT\backend"
if (-not (Test-Path "venv")) {
    python -m venv venv
}
& "$ROOT\backend\venv\Scripts\python.exe" -m pip install --upgrade pip --quiet
& "$ROOT\backend\venv\Scripts\pip.exe" install -r requirements.txt --quiet
Write-Host "  OK: Python paketleri yuklendi"
Pop-Location

# 4) Backend .env oluştur
Write-Host "`n[4/6] Backend .env hazirlaniyor..." -ForegroundColor Green
$envPath = "$ROOT\backend\.env"
if (-not (Test-Path $envPath)) {
    # Rastgele JWT secret üret
    $jwt = -join ((48..57) + (97..102) | Get-Random -Count 64 | ForEach-Object {[char]$_})
    $sqlitePath = ("$ROOT\backend\target_envanter.db").Replace("\", "/")
    @"
SQLITE_PATH="$sqlitePath"
JWT_SECRET="$jwt"
ADMIN_USERNAME="envanter@target.local"
ADMIN_PASSWORD="admin"
CORS_ORIGINS="http://localhost,http://localhost:3000"
MONGO_URL="mongodb://localhost:27017"
DB_NAME="not_used"
"@ | Out-File -FilePath $envPath -Encoding utf8
    Write-Host "  OK: backend\.env olusturuldu (JWT_SECRET rastgele uretildi)"
    Write-Host "  ! ADMIN_PASSWORD'u backend\.env icinden degistirip guvenli yapin" -ForegroundColor Yellow
} else {
    Write-Host "  OK: backend\.env zaten mevcut, dokunulmadi"
}

# 5) Frontend
Write-Host "`n[5/6] Frontend bagimliliklari yukleniyor (bu birkac dakika alabilir)..." -ForegroundColor Green
Push-Location "$ROOT\frontend"
yarn install --silent
Write-Host "  OK: Node paketleri yuklendi"

# Frontend .env
$feEnv = "$ROOT\frontend\.env"
if (-not (Test-Path $feEnv)) {
    @"
REACT_APP_BACKEND_URL=http://localhost:8001
WDS_SOCKET_PORT=0
"@ | Out-File -FilePath $feEnv -Encoding utf8
    Write-Host "  OK: frontend\.env olusturuldu"
}

# Production build
Write-Host "`n[6/6] Frontend production build aliniyor..." -ForegroundColor Green
yarn build
Pop-Location
Write-Host "  OK: frontend\build hazir"

# Serve global kurulumu
Write-Host "`nServe global yukleniyor (statik web sunucusu)..." -ForegroundColor Green
yarn global add serve --silent

Write-Host "`n================================================" -ForegroundColor Cyan
Write-Host " KURULUM TAMAMLANDI" -ForegroundColor Green
Write-Host "================================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "Sistemi baslatmak icin:" -ForegroundColor Yellow
Write-Host "  1) Backend'i baslat:  .\deploy\start-backend.bat" -ForegroundColor White
Write-Host "  2) Frontend'i baslat: .\deploy\start-frontend.bat" -ForegroundColor White
Write-Host ""
Write-Host "Tarayicidan erisim: http://localhost:3000" -ForegroundColor White
Write-Host "Varsayilan giris:   envanter@target.local / admin" -ForegroundColor White
Write-Host ""
Write-Host "Windows Service olarak kurmak icin: .\deploy\install-services.ps1" -ForegroundColor Cyan
