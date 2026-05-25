# PRD - Target Envanter Sistemi

## Original Problem Statement (Turkish)
Tam yetkili Admin + standart User rolleri ile çalışan, 9 şirketli (Nexora Yatırım Holding A.Ş., Target Bilişim, Hedef Grup, Aktif Tüketim, Yelken Ticaret, Retail Log, İdeal A.Ş., Değişim Grup, Target Trade) donanım envanteri sistemi. Kullanıcılar yalnızca atanmış şirket(ler)inin envanterini görür. Excel/PDF rapor, Servis Yönetim modülü, History/Log denetim günlüğü, RBAC yetkilendirme.

## Architecture
- **Backend**: FastAPI + SQLite (SQLAlchemy 2.x sync) + JWT (PyJWT) + bcrypt
- **Frontend**: React 19 + Shadcn UI + Tailwind + Recharts + Phosphor icons
- **DB Path**: `/app/backend/target_envanter.db`
- **Auth**: Bearer token (localStorage `te_token`) + httpOnly cookie (`access_token`)

## User Personas
1. **Admin (Sistem Yöneticisi)** – Tam yetki, 9 şirketin tamamı, kullanıcı/yetki yönetimi, log görüntüleme
2. **Standart Kullanıcı** – Admin'in atadığı şirket(ler) + atadığı yetkiler kadar erişim

## Core Requirements (static)
- 9 default şirket seed'lenir + yeni eklenebilir
- Envanter alanları: Kullanıcı, Donanım ID, Kullanıcı ID, Cihaz Cinsi, Şirket, Bölge, Marka-Model, Seri No, IMEI I/II, Fatura Tarihi, Tedarikçi, Açıklama, Windows/Office Lisans
- Servis alanları: ... + Sevk Tarihi, Servis Firması, Durum (Beklemede/Serviste/Tamamlandı/İptal)
- Yetkiler: inventory:view/add/edit/delete, service:view/add/edit/delete, companies:manage, users:manage, logs:view, export:use
- Tüm CRUD işlemleri activity_logs tablosuna yazılır
- Excel (openpyxl) + PDF (reportlab) export
- Default admin: `admin / admin`

## Implemented (2026-02 — 1st finish)
- ✅ JWT login + bcrypt + 12 saat token
- ✅ 9 şirket + admin seed (startup)
- ✅ Envanter CRUD + filtre (şirket/cihaz türü/arama) + RBAC + şirket izolasyonu
- ✅ Servis CRUD + durum filtresi
- ✅ Şirket CRUD
- ✅ Kullanıcı CRUD + per-permission ve per-company atama
- ✅ Activity log + denetim sayfası
- ✅ Dashboard (4 stat card + şirket bazlı bar chart + cihaz türü dağılımı + son 10 log)
- ✅ Excel & PDF export (envanter & servis)
- ✅ Login (split-screen), Sidebar layout, ProtectedRoute, 403 ekranı
- ✅ Test: 20/20 backend pytest geçti, tüm frontend flow'lar çalışıyor

## Prioritized Backlog
### P1 (Sonraki sürüm)
- [ ] Mail bildirim entegrasyonu (Resend/SendGrid) - yetkisiz erişim uyarısı, raporlar
- [ ] Otomatik SQL backup (cron job)
- [ ] CSV import (toplu envanter yükleme)
- [ ] Cihaz QR/Barkod oluşturma & okuma
- [ ] Fatura/Sevk Tarihi alanlarında shadcn Calendar (browser default yerine)
- [ ] Chart "veri yok" placeholder'ı (boş şirketlerde)

### P2
- [ ] Mobil PWA optimizasyonu
- [ ] Toplu düzenleme (multi-select)
- [ ] Cihaz lokasyon takibi
- [ ] Dashboard'a kapsamlı analitik widget'ları
- [ ] Çoklu dil (EN)
- [ ] SMS bildirim
- [ ] Otomatik envanter sayım önerileri

## Next Tasks
1. Kullanıcı manuel testle gözden geçirmesi
2. Mail entegrasyonu istendiği aşamada Resend/SendGrid API key talebi
3. Domain bağlama (production hazır olduğunda)
