import React from "react";
import { PageHeader } from "@/components/Layout";
import { useAuth } from "@/context/AuthContext";
import { Gear, ShieldCheck, Buildings, UsersThree, ListMagnifyingGlass } from "@phosphor-icons/react";
import { Link } from "react-router-dom";
import BackupCard from "@/components/BackupCard";

export default function Settings() {
  const { user } = useAuth();

  const cards = [
    {
      label: "Kullanıcı Yönetimi",
      desc: "Kullanıcı oluştur, yetki ata, pasifleştir",
      to: "/kullanicilar",
      icon: UsersThree,
      adminOnly: true,
    },
    {
      label: "Şirket Yönetimi",
      desc: "9 varsayılan şirket. Yeni şirket ekleyebilirsiniz",
      to: "/sirketler",
      icon: Buildings,
    },
    {
      label: "Log Kayıtları",
      desc: "Sistemde yapılan tüm işlemlerin geçmişi",
      to: "/loglar",
      icon: ListMagnifyingGlass,
      permission: "logs:view",
    },
  ];

  const { hasPermission } = useAuth();
  const visible = cards.filter((c) => {
    if (c.adminOnly) return user?.role === "admin";
    if (c.permission) return hasPermission(c.permission);
    return true;
  });

  return (
    <div data-testid="settings-page">
      <PageHeader
        title="Ayarlar"
        subtitle="Sistem ve hesap ayarlarınız"
        breadcrumbs={["Target Envanter", "Ayarlar"]}
      />

      <div className="px-8 py-6 space-y-6">
        <div className="te-card p-6">
          <div className="overline mb-2">Hesap</div>
          <h3 className="font-display text-xl">Profil Bilgileri</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4 text-sm">
            <Info label="Kullanıcı Adı" value={user?.username} />
            <Info label="Ad Soyad" value={user?.full_name || "—"} />
            <Info label="E-posta" value={user?.email || "—"} />
            <Info label="Rol" value={user?.role === "admin" ? "Yönetici (Tam Yetki)" : "Standart Kullanıcı"} />
            <Info
              label="Yetkiler"
              value={user?.role === "admin" ? "Tüm yetkiler" : `${(user?.permissions || []).length} yetki`}
            />
            <Info label="Atanmış Şirketler" value={`${(user?.company_ids || []).length} şirket`} />
          </div>
        </div>

        <div>
          <div className="overline mb-3">Yönetim</div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {visible.map((c) => {
              const Icon = c.icon;
              return (
                <Link
                  key={c.to}
                  to={c.to}
                  className="te-card p-5 hover:shadow-md transition-shadow group block"
                  data-testid={`settings-link-${c.to.replace("/", "")}`}
                >
                  <div className="w-10 h-10 bg-blue-50 text-[var(--te-brand)] flex items-center justify-center rounded-sm mb-3 group-hover:bg-[var(--te-brand)] group-hover:text-white transition-colors">
                    <Icon size={20} weight="duotone" />
                  </div>
                  <div className="font-semibold">{c.label}</div>
                  <div className="text-xs text-slate-500 mt-1">{c.desc}</div>
                </Link>
              );
            })}
          </div>
        </div>

        <BackupCard />

        <div className="te-card p-6">
          <div className="flex items-center gap-2 mb-3">
            <ShieldCheck size={18} weight="duotone" className="text-emerald-600" />
            <div className="overline">Güvenlik & Sistem</div>
          </div>
          <ul className="text-sm text-slate-600 space-y-2">
            <li>● Şifreler bcrypt ile güvenli şekilde hashlenir</li>
            <li>● JWT tabanlı oturum (12 saat geçerlilik)</li>
            <li>● Tüm işlemler log kayıtlarında izlenir</li>
            <li>● Rol bazlı yetkilendirme (RBAC) ve şirket bazlı veri izolasyonu</li>
            <li className="text-slate-400">○ Mail bildirimi (sonraki sürümde)</li>
            <li className="text-slate-400">○ Otomatik yedekleme (sonraki sürümde)</li>
          </ul>
        </div>
      </div>
    </div>
  );
}

function Info({ label, value }) {
  return (
    <div>
      <div className="text-xs uppercase tracking-wider text-slate-500 mb-1">{label}</div>
      <div className="font-medium">{value || "—"}</div>
    </div>
  );
}
