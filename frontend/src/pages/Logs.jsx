import React, { useEffect, useState } from "react";
import { PageHeader } from "@/components/Layout";
import api from "@/lib/api";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const ACTION_LABELS = {
  create: { label: "Oluşturma", cls: "bg-emerald-50 text-emerald-700" },
  update: { label: "Güncelleme", cls: "bg-blue-50 text-blue-700" },
  delete: { label: "Silme", cls: "bg-red-50 text-red-700" },
  login: { label: "Giriş", cls: "bg-slate-100 text-slate-700" },
  login_failed: { label: "Başarısız", cls: "bg-amber-50 text-amber-700" },
};

const ENTITY_LABELS = {
  inventory: "Envanter",
  service: "Servis",
  user: "Kullanıcı",
  company: "Şirket",
  auth: "Kimlik",
};

export default function Logs() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({ entity: "", action: "" });

  const load = async () => {
    setLoading(true);
    const params = {};
    if (filters.entity) params.entity = filters.entity;
    if (filters.action) params.action = filters.action;
    try {
      const { data } = await api.get("/logs", { params });
      setLogs(data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); /* eslint-disable-next-line */ }, [filters]);

  return (
    <div data-testid="logs-page">
      <PageHeader
        title="Log Kayıtları"
        subtitle="Sistemde yapılan tüm işlemlerin denetim günlüğü"
        breadcrumbs={["Target Envanter", "Log Kayıtları"]}
      />

      <div className="px-8 py-4 bg-white border-b border-[var(--te-border)] flex flex-wrap gap-3">
        <Select
          value={filters.entity || "all"}
          onValueChange={(v) => setFilters({ ...filters, entity: v === "all" ? "" : v })}
        >
          <SelectTrigger className="w-[200px] h-9 rounded-sm"><SelectValue placeholder="Varlık" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Tüm varlıklar</SelectItem>
            <SelectItem value="inventory">Envanter</SelectItem>
            <SelectItem value="service">Servis</SelectItem>
            <SelectItem value="user">Kullanıcı</SelectItem>
            <SelectItem value="company">Şirket</SelectItem>
            <SelectItem value="auth">Kimlik</SelectItem>
          </SelectContent>
        </Select>
        <Select
          value={filters.action || "all"}
          onValueChange={(v) => setFilters({ ...filters, action: v === "all" ? "" : v })}
        >
          <SelectTrigger className="w-[200px] h-9 rounded-sm"><SelectValue placeholder="İşlem" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Tüm işlemler</SelectItem>
            <SelectItem value="create">Oluşturma</SelectItem>
            <SelectItem value="update">Güncelleme</SelectItem>
            <SelectItem value="delete">Silme</SelectItem>
            <SelectItem value="login">Giriş</SelectItem>
            <SelectItem value="login_failed">Başarısız Giriş</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="px-8 py-6">
        <div className="te-card overflow-hidden">
          <div className="overflow-x-auto max-h-[calc(100vh-280px)]">
            <table className="te-table">
              <thead>
                <tr>
                  <th>Tarih</th>
                  <th>Kullanıcı</th>
                  <th>İşlem</th>
                  <th>Varlık</th>
                  <th>Açıklama</th>
                  <th>IP</th>
                </tr>
              </thead>
              <tbody>
                {loading && (<tr><td colSpan={6} className="text-center py-10 text-slate-500">Yükleniyor…</td></tr>)}
                {!loading && logs.length === 0 && (<tr><td colSpan={6} className="text-center py-10 text-slate-500">Kayıt yok</td></tr>)}
                {logs.map((l) => {
                  const a = ACTION_LABELS[l.action] || { label: l.action, cls: "bg-slate-100 text-slate-700" };
                  return (
                    <tr key={l.id}>
                      <td className="font-mono text-xs text-slate-500 whitespace-nowrap">
                        {new Date(l.created_at).toLocaleString("tr-TR")}
                      </td>
                      <td className="font-medium">{l.username || "—"}</td>
                      <td>
                        <span className={`px-2 py-0.5 text-[11px] uppercase tracking-wider font-semibold rounded-sm ${a.cls}`}>
                          {a.label}
                        </span>
                      </td>
                      <td className="text-xs font-mono uppercase">{ENTITY_LABELS[l.entity] || l.entity}</td>
                      <td className="text-slate-600">{l.details || "—"}</td>
                      <td className="font-mono text-xs text-slate-500">{l.ip_address || "—"}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
