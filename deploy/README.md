# Target Envanter Sistemi - Windows On-Premise Kurulum

Bu klasor Windows 11/Server uzerinde sistemi calistirmak icin gerekli script'leri icerir.

## Hizli Baslangic (Ozet)

```powershell
# 1) Repo'yu klonla
cd C:\
git clone https://github.com/itdestek34-cmyk/Test.git target-envanter
cd target-envanter

# 2) Otomatik kurulum
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass -Force
.\deploy\windows-setup.ps1

# 3a) Manuel calistirma (test)
.\deploy\start-backend.bat
.\deploy\start-frontend.bat

# 3b) Veya Windows Service olarak kur (uretim)
# Once NSSM indirin: https://nssm.cc/download -> C:\nssm\
.\deploy\install-services.ps1
```

Tarayicidan: http://localhost:3000  
Giris: `envanter@target.local` / `admin`

---

## On Gereksinimler

| Yazilim | Surum | Link |
|---------|-------|------|
| Python  | 3.11+ | https://www.python.org/downloads/ (PATH ekle!) |
| Node.js | 20 LTS | https://nodejs.org/ |
| Git     | son   | https://git-scm.com/download/win |
| NSSM    | son   | https://nssm.cc/download (Service icin) |

## Dosyalar

- `windows-setup.ps1` — Tum bagimliliklari yukler, `.env` olusturur, frontend build alir
- `start-backend.bat` — Backend'i manuel calistirir (test icin)
- `start-frontend.bat` — Frontend'i manuel calistirir (test icin)
- `install-services.ps1` — Windows Service olarak kurar (uretim icin, NSSM gerekli)
- `backup.ps1` — Gunluk SQLite yedekleme (Task Scheduler ile)

## Domain & HTTPS

Ic domain (orn: `envanter.target.local`) ile erismek icin IIS reverse proxy kurulumu README-WINDOWS-FULL.md icindedir.

## Veri Tasima (Cloud -> On-Premise)

1. Emergent'te: **Ayarlar -> Veritabani -> Yedek Indir (.db)**
2. Windows sunucuda: **Ayarlar -> Veritabani -> Yedekten Geri Yukle**

Tum envanter, kullanicilar, sirketler, log'lar aynen tasinir.

## Sorun Giderme

| Sorun | Cozum |
|-------|-------|
| `pip install` hata | Visual C++ Build Tools yukleyin |
| Service baslamiyor | `services.msc` -> servis -> Properties -> Log On |
| 502 / connection refused | `sc query TargetEnvanterBackend` ile durumu kontrol |
| Frontend bos sayfa | F12 Console + `frontend\logs\frontend.log` |
| CORS hatasi | `backend\.env` icinde `CORS_ORIGINS` listesine domain ekle |

## Servis Komutlari

```powershell
sc query  TargetEnvanterBackend     # Durum
sc start  TargetEnvanterBackend     # Baslat
sc stop   TargetEnvanterBackend     # Durdur
sc delete TargetEnvanterBackend     # Kaldir
```
