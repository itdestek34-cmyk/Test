import React, { useEffect, useState } from "react";
import { PageHeader } from "@/components/Layout";
import api, { API, formatApiErrorDetail } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { toast } from "sonner";
import {
  Plus,
  Pencil,
  Trash,
  MagnifyingGlass,
  FileXls,
  FilePdf,
} from "@phosphor-icons/react";

const DEVICE_TYPES = ["Notebook", "Desktop", "Monitör", "Telefon", "Kamera", "Switch", "Firewall", "Router", "Tablet", "Yazıcı", "Diğer"];
const DURUMLAR = ["Beklemede", "Serviste", "Tamamlandı", "İptal"];

const EMPTY = {
  kullanici: "", donanim_id: "", kullanici_id: "", cihaz_cinsi: "", company_id: "",
  bolge: "", marka_model: "", seri_numarasi: "", imei_1: "", imei_2: "",
  sevk_tarihi: "", servis: "", durum: "Beklemede", aciklama: "",
};

export default function Service() {
  const { hasPermission } = useAuth();
  const [items, setItems] = useState([]);
  const [companies, setCompanies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({ company_id: "", durum: "", search: "" });
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [deleteId, setDeleteId] = useState(null);

  const load = async () => {
    setLoading(true);
    const params = {};
    if (filters.company_id) params.company_id = filters.company_id;
    if (filters.durum) params.durum = filters.durum;
    if (filters.search) params.search = filters.search;
    try {
      const { data } = await api.get("/service", { params });
      setItems(data);
    } catch (e) {
      toast.error(formatApiErrorDetail(e.response?.data?.detail));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    api.get("/companies").then((r) => setCompanies(r.data));
  }, []);

  useEffect(() => {
    const t = setTimeout(load, 200);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filters]);

  const onOpen = (item) => {
    if (item) {
      setEditing(item);
      setForm({ ...EMPTY, ...item, company_id: item.company_id || "" });
    } else {
      setEditing(null);
      setForm(EMPTY);
    }
    setOpen(true);
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    const payload = { ...form };
    if (!payload.company_id) payload.company_id = null;
    try {
      if (editing) {
        await api.put(`/service/${editing.id}`, payload);
        toast.success("Servis kaydı güncellendi");
      } else {
        await api.post("/service", payload);
        toast.success("Servis kaydı eklendi");
      }
      setOpen(false);
      load();
    } catch (e) {
      toast.error(formatApiErrorDetail(e.response?.data?.detail));
    }
  };

  const onDelete = async () => {
    try {
      await api.delete(`/service/${deleteId}`);
      toast.success("Kayıt silindi");
      setDeleteId(null);
      load();
    } catch (e) {
      toast.error(formatApiErrorDetail(e.response?.data?.detail));
    }
  };

  const exportFile = async (format) => {
    const token = localStorage.getItem("te_token");
    const url = `${API}/export/service?format=${format}`;
    try {
      const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` }, credentials: "include" });
      if (!res.ok) {
        const j = await res.json().catch(() => ({ detail: "Hata" }));
        toast.error(formatApiErrorDetail(j.detail));
        return;
      }
      const blob = await res.blob();
      const link = document.createElement("a");
      link.href = URL.createObjectURL(blob);
      link.download = format === "excel" ? "servis.xlsx" : "servis.pdf";
      link.click();
      URL.revokeObjectURL(link.href);
    } catch (e) {
      toast.error("İndirme başarısız");
    }
  };

  const canAdd = hasPermission("service:add");
  const canEdit = hasPermission("service:edit");
  const canDelete = hasPermission("service:delete");
  const canExport = hasPermission("export:use");

  const durumBadge = (d) => {
    const map = {
      "Beklemede": "bg-amber-50 text-amber-700",
      "Serviste": "bg-blue-50 text-blue-700",
      "Tamamlandı": "bg-emerald-50 text-emerald-700",
      "İptal": "bg-red-50 text-red-700",
    };
    return (
      <span className={`px-2 py-0.5 text-[11px] uppercase tracking-wider font-semibold rounded-sm ${map[d] || "bg-slate-100 text-slate-700"}`}>
        {d || "—"}
      </span>
    );
  };

  return (
    <div data-testid="service-page">
      <PageHeader
        title="Servis Yönetimi"
        subtitle={`${items.length} servis kaydı`}
        breadcrumbs={["Target Envanter", "Servis"]}
        actions={
          <>
            {canExport && (
              <>
                <Button variant="outline" size="sm" onClick={() => exportFile("excel")} className="rounded-sm" data-testid="service-export-excel-button">
                  <FileXls size={16} className="mr-1.5" /> Excel
                </Button>
                <Button variant="outline" size="sm" onClick={() => exportFile("pdf")} className="rounded-sm" data-testid="service-export-pdf-button">
                  <FilePdf size={16} className="mr-1.5" /> PDF
                </Button>
              </>
            )}
            {canAdd && (
              <Button onClick={() => onOpen(null)} className="rounded-sm bg-[var(--te-brand)] hover:bg-[var(--te-brand-hover)]" data-testid="service-add-button">
                <Plus size={16} className="mr-1.5" /> Yeni Servis
              </Button>
            )}
          </>
        }
      />

      <div className="px-8 py-4 bg-white border-b border-[var(--te-border)] flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[240px] max-w-md">
          <MagnifyingGlass size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <Input
            placeholder="Ara: Kullanıcı, Marka, Servis…"
            value={filters.search}
            onChange={(e) => setFilters({ ...filters, search: e.target.value })}
            className="pl-9 rounded-sm h-9"
            data-testid="service-search-input"
          />
        </div>
        <Select
          value={filters.company_id || "all"}
          onValueChange={(v) => setFilters({ ...filters, company_id: v === "all" ? "" : v })}
        >
          <SelectTrigger className="w-[200px] h-9 rounded-sm"><SelectValue placeholder="Şirket" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Tüm şirketler</SelectItem>
            {companies.map((c) => (<SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>))}
          </SelectContent>
        </Select>
        <Select
          value={filters.durum || "all"}
          onValueChange={(v) => setFilters({ ...filters, durum: v === "all" ? "" : v })}
        >
          <SelectTrigger className="w-[180px] h-9 rounded-sm"><SelectValue placeholder="Durum" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Tüm durumlar</SelectItem>
            {DURUMLAR.map((d) => (<SelectItem key={d} value={d}>{d}</SelectItem>))}
          </SelectContent>
        </Select>
      </div>

      <div className="px-8 py-6">
        <div className="te-card overflow-hidden">
          <div className="overflow-x-auto max-h-[calc(100vh-280px)]">
            <table className="te-table">
              <thead>
                <tr>
                  <th>Kullanıcı</th>
                  <th>Donanım ID</th>
                  <th>Cihaz</th>
                  <th>Şirket</th>
                  <th>Marka-Model</th>
                  <th>Sevk Tarihi</th>
                  <th>Servis</th>
                  <th>Durum</th>
                  <th className="text-right">İşlem</th>
                </tr>
              </thead>
              <tbody>
                {loading && (<tr><td colSpan={9} className="text-center py-10 text-slate-500">Yükleniyor…</td></tr>)}
                {!loading && items.length === 0 && (<tr><td colSpan={9} className="text-center py-10 text-slate-500">Kayıt yok</td></tr>)}
                {items.map((s) => (
                  <tr key={s.id}>
                    <td className="font-medium">{s.kullanici || "—"}</td>
                    <td className="font-mono text-xs">{s.donanim_id || "—"}</td>
                    <td>{s.cihaz_cinsi || "—"}</td>
                    <td className="text-slate-600">{s.company_name || "—"}</td>
                    <td>{s.marka_model || "—"}</td>
                    <td className="font-mono text-xs text-slate-500">{s.sevk_tarihi || "—"}</td>
                    <td>{s.servis || "—"}</td>
                    <td>{durumBadge(s.durum)}</td>
                    <td className="text-right">
                      <div className="flex items-center justify-end gap-1">
                        {canEdit && (
                          <button onClick={() => onOpen(s)} className="p-1.5 hover:bg-slate-100 rounded-sm text-slate-600 hover:text-blue-600">
                            <Pencil size={15} />
                          </button>
                        )}
                        {canDelete && (
                          <button onClick={() => setDeleteId(s.id)} className="p-1.5 hover:bg-red-50 rounded-sm text-slate-600 hover:text-red-600">
                            <Trash size={15} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-3xl rounded-sm">
          <DialogHeader>
            <DialogTitle className="font-display text-2xl">
              {editing ? "Servis Kaydı Düzenle" : "Yeni Servis Kaydı"}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={onSubmit} className="space-y-5">
            <div className="overline">Cihaz & Atama</div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <Field label="Kullanıcı" value={form.kullanici} onChange={(v) => setForm({ ...form, kullanici: v })} />
              <Field label="Kullanıcı ID" value={form.kullanici_id} onChange={(v) => setForm({ ...form, kullanici_id: v })} />
              <Field label="Donanım ID" value={form.donanim_id} onChange={(v) => setForm({ ...form, donanim_id: v })} />
              <SelectField label="Cihaz Cinsi" value={form.cihaz_cinsi} options={DEVICE_TYPES} onChange={(v) => setForm({ ...form, cihaz_cinsi: v })} />
              <SelectField label="Şirket" value={form.company_id} options={companies.map((c) => ({ value: c.id, label: c.name }))} onChange={(v) => setForm({ ...form, company_id: v })} />
              <Field label="Bölge" value={form.bolge} onChange={(v) => setForm({ ...form, bolge: v })} />
              <Field label="Marka-Model" value={form.marka_model} onChange={(v) => setForm({ ...form, marka_model: v })} />
              <Field label="Seri No" value={form.seri_numarasi} onChange={(v) => setForm({ ...form, seri_numarasi: v })} />
              <Field label="IMEI I" value={form.imei_1} onChange={(v) => setForm({ ...form, imei_1: v })} />
              <Field label="IMEI II" value={form.imei_2} onChange={(v) => setForm({ ...form, imei_2: v })} />
            </div>

            <div className="overline">Servis</div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <Field label="Sevk Tarihi" type="date" value={form.sevk_tarihi} onChange={(v) => setForm({ ...form, sevk_tarihi: v })} />
              <Field label="Servis Firması" value={form.servis} onChange={(v) => setForm({ ...form, servis: v })} />
              <SelectField label="Durum" value={form.durum} options={DURUMLAR} onChange={(v) => setForm({ ...form, durum: v })} />
            </div>

            <div>
              <label className="text-xs uppercase tracking-wider font-semibold text-slate-600 block mb-2">Açıklama</label>
              <Textarea
                value={form.aciklama}
                onChange={(e) => setForm({ ...form, aciklama: e.target.value })}
                rows={3}
                className="rounded-sm"
              />
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)} className="rounded-sm">İptal</Button>
              <Button type="submit" className="rounded-sm bg-[var(--te-brand)] hover:bg-[var(--te-brand-hover)]" data-testid="service-form-submit">
                {editing ? "Güncelle" : "Kaydet"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!deleteId} onOpenChange={(v) => !v && setDeleteId(null)}>
        <AlertDialogContent className="rounded-sm">
          <AlertDialogHeader>
            <AlertDialogTitle>Kayıt Silinsin Mi?</AlertDialogTitle>
            <AlertDialogDescription>Bu servis kaydı kalıcı olarak silinecek.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="rounded-sm">İptal</AlertDialogCancel>
            <AlertDialogAction onClick={onDelete} className="rounded-sm bg-red-600 hover:bg-red-700">Sil</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function Field({ label, value, onChange, type = "text" }) {
  return (
    <div>
      <label className="text-xs font-medium text-slate-600 block mb-1.5">{label}</label>
      <Input type={type} value={value || ""} onChange={(e) => onChange(e.target.value)} className="rounded-sm h-9" />
    </div>
  );
}

function SelectField({ label, value, onChange, options }) {
  const opts = options.map((o) => (typeof o === "string" ? { value: o, label: o } : o));
  return (
    <div>
      <label className="text-xs font-medium text-slate-600 block mb-1.5">{label}</label>
      <Select value={value || ""} onValueChange={onChange}>
        <SelectTrigger className="h-9 rounded-sm"><SelectValue placeholder="Seçin…" /></SelectTrigger>
        <SelectContent>
          {opts.map((o) => (<SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>))}
        </SelectContent>
      </Select>
    </div>
  );
}
