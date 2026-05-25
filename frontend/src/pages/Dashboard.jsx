import React, { useEffect, useState } from "react";
import { PageHeader } from "@/components/Layout";
import api from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import {
  Devices,
  Wrench,
  Buildings,
  UsersThree,
  TrendUp,
} from "@phosphor-icons/react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  Cell,
} from "recharts";

const PIE_COLORS = ["#0052CC", "#F59E0B", "#10B981", "#3B82F6", "#8B5CF6", "#EC4899", "#14B8A6", "#F97316", "#84CC16"];

function StatCard({ label, value, hint, icon: Icon, accent, testId }) {
  return (
    <div className="te-stat" data-testid={testId}>
      <div className="flex items-start justify-between">
        <div>
          <div className="overline">{label}</div>
          <div className="font-display text-4xl mt-3">{value}</div>
          {hint && <div className="text-xs text-slate-500 mt-1">{hint}</div>}
        </div>
        <div className={`w-10 h-10 flex items-center justify-center rounded-sm ${accent}`}>
          <Icon size={20} weight="duotone" />
        </div>
      </div>
    </div>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get("/dashboard/stats")
      .then((r) => setStats(r.data))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div data-testid="dashboard-page">
      <PageHeader
        title={`Hoş geldin, ${user?.full_name || user?.username}`}
        subtitle="Sistem genel durumu ve son aktiviteler"
        breadcrumbs={["Target Envanter", "Pano"]}
      />

      <div className="px-8 py-6 space-y-6">
        {loading || !stats ? (
          <div className="text-sm text-slate-500">Yükleniyor…</div>
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <StatCard
                label="Toplam Envanter"
                value={stats.total_inventory}
                hint="Tüm cihazlar"
                icon={Devices}
                accent="bg-blue-50 text-blue-600"
                testId="stat-inventory"
              />
              <StatCard
                label="Servis Kayıtları"
                value={stats.total_service}
                hint="Açık ve kapalı"
                icon={Wrench}
                accent="bg-amber-50 text-amber-600"
                testId="stat-service"
              />
              <StatCard
                label="Şirketler"
                value={stats.total_companies}
                hint={user?.role === "admin" ? "Tüm şirketler" : "Atanmış şirketler"}
                icon={Buildings}
                accent="bg-emerald-50 text-emerald-600"
                testId="stat-companies"
              />
              <StatCard
                label="Kullanıcılar"
                value={user?.role === "admin" ? stats.total_users : "—"}
                hint={user?.role === "admin" ? "Sistemdeki tüm kullanıcılar" : "Sadece yönetici"}
                icon={UsersThree}
                accent="bg-violet-50 text-violet-600"
                testId="stat-users"
              />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="te-card p-5 lg:col-span-2">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <div className="overline">Envanter Dağılımı</div>
                    <h3 className="font-display text-xl mt-1">Şirket Bazında Cihazlar</h3>
                  </div>
                  <TrendUp size={20} className="text-slate-400" />
                </div>
                <div className="h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={stats.inventory_by_company}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                      <XAxis dataKey="name" tick={{ fontSize: 10 }} angle={-15} textAnchor="end" height={60} />
                      <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
                      <Tooltip contentStyle={{ fontSize: 12, borderRadius: 4 }} />
                      <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                        {stats.inventory_by_company.map((row) => (
                          <Cell key={row.name} fill={PIE_COLORS[stats.inventory_by_company.indexOf(row) % PIE_COLORS.length]} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="te-card p-5">
                <div className="overline">Cihaz Türleri</div>
                <h3 className="font-display text-xl mt-1 mb-3">Tür Dağılımı</h3>
                <div className="space-y-2">
                  {stats.inventory_by_type.length === 0 && (
                    <div className="text-sm text-slate-500">Henüz veri yok</div>
                  )}
                  {stats.inventory_by_type.map((row, i) => {
                    const total = stats.total_inventory || 1;
                    const pct = Math.round((row.count / total) * 100);
                    return (
                      <div key={row.name} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-medium">{row.name}</span>
                          <span className="font-mono text-slate-500">{row.count} · {pct}%</span>
                        </div>
                        <div className="h-1.5 bg-slate-100 rounded-sm overflow-hidden">
                          <div
                            className="h-full"
                            style={{ width: `${pct}%`, background: PIE_COLORS[i % PIE_COLORS.length] }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {user?.role === "admin" && stats.recent_logs.length > 0 && (
              <div className="te-card overflow-hidden">
                <div className="px-5 py-4 border-b border-[var(--te-border)] flex items-center justify-between">
                  <div>
                    <div className="overline">Aktivite</div>
                    <h3 className="font-display text-xl mt-1">Son İşlemler</h3>
                  </div>
                </div>
                <div className="overflow-x-auto">
                  <table className="te-table">
                    <thead>
                      <tr>
                        <th>Kullanıcı</th>
                        <th>İşlem</th>
                        <th>Varlık</th>
                        <th>Açıklama</th>
                        <th>Tarih</th>
                      </tr>
                    </thead>
                    <tbody>
                      {stats.recent_logs.map((l) => (
                        <tr key={l.id}>
                          <td className="font-medium">{l.username || "—"}</td>
                          <td><ActionBadge action={l.action} /></td>
                          <td className="font-mono text-xs uppercase">{l.entity}</td>
                          <td className="text-slate-600">{l.details || "—"}</td>
                          <td className="text-slate-500 font-mono text-xs">
                            {new Date(l.created_at).toLocaleString("tr-TR")}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

function ActionBadge({ action }) {
  const map = {
    create: "bg-emerald-50 text-emerald-700",
    update: "bg-blue-50 text-blue-700",
    delete: "bg-red-50 text-red-700",
    login: "bg-slate-100 text-slate-700",
    login_failed: "bg-amber-50 text-amber-700",
    access_denied: "bg-amber-50 text-amber-700",
  };
  const label = {
    create: "Oluşturma",
    update: "Güncelleme",
    delete: "Silme",
    login: "Giriş",
    login_failed: "Başarısız Giriş",
    access_denied: "Erişim Reddi",
  };
  return (
    <span className={`px-2 py-0.5 text-[11px] uppercase tracking-wider font-semibold rounded-sm ${map[action] || "bg-slate-100 text-slate-700"}`}>
      {label[action] || action}
    </span>
  );
}
