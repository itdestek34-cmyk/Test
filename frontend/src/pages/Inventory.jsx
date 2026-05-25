import React, { useEffect, useMemo, useState } from "react";
import { PageHeader } from "@/components/Layout";
import api from "@/lib/api";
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
  Funnel,
} from "@phosphor-icons/react";
import { API, formatApiErrorDetail } from "@/lib/api";

const DEVICE_TYPES = ["Notebook", "Desktop", "Monitör", "Telefon", "Kamera", "Switch", "Firewall", "Router", "Tablet", "Yazıcı", "Diğer"];

const EMPTY = {
  kullanici: "",
  donanim_id: "",
  kullanici_id: "",
  cihaz_cinsi: "",
  company_id: "",
  bolge: "",
  marka_model: "",
  seri_numarasi: "",
  imei_1: "",
  imei_2: "",
  fatura_tarihi: "",
  tedarikci: "",
  aciklama: "",
  windows_lisans: "",
  office_lisans: "",
};

export default function Inventory() {
  const { hasPermission } = useAuth();
  const [items, setItems] = useState([]);
  const [companies, setCompanies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({ company_id: "", cihaz_cinsi: "", search: "" });
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [deleteId, setDeleteId] = useState(null);

  const load = async () => {
    setLoading(true);
    const params = {};
    if (filters.company_id) params.company_id = filters.company_id;
    if (filters.cihaz_cinsi) params.cihaz_cinsi = filters.cihaz_cinsi;
    if (filters.search) params.search = filters.search;
    try {
      const { data } = await api.get("/inventory", { params });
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
  }, [filters.company_id, filters.cihaz_cinsi, filters.search]);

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
        await api.put(`/inventory/${editing.id}`, payload);
        toast.success("Envanter güncellendi");
      } else {
        await api.post("/inventory", payload);
        toast.success("Envanter eklendi");
      }
      setOpen(false);
      load();
    } catch (e) {
      toast.error(formatApiErrorDetail(e.response?.data?.detail));
    }
  };

  const onDelete = async () => {
    try {
      await api.delete(`/inventory/${deleteId}`);
      toast.success("Kayıt silindi");
      setDeleteId(null);
      load();
    } catch (e) {
      toast.error(formatApiErrorDetail(e.response?.data?.detail));
    }
  };

  const exportFile = async (format) => {
    const token = localStorage.getItem("te_token");
    const url = `${API}/export/inventory?format=${format}${filters.company_id ? `&company_id=${filters.company_id}` : ""}`;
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
      link.download = format === "excel" ? "envanter.xlsx" : "envanter.pdf";
      link.click();
      URL.revokeObjectURL(link.href);
    } catch (e) {
      toast.error("İndirme başarısız");
    }
  };

  const canAdd = hasPermission("inventory:add");
  const canEdit = hasPermission("inventory:edit");
  const canDelete = hasPermission("inventory:delete");
  const canExport = hasPermission("export:use");

  return (
    <div data-testid="inventory-page">
      <PageHeader
        title="Envanter"
        subtitle={`${items.length} cihaz listeleniyor`}
        breadcrumbs={["Target Envanter", "Envanter"]}
        actions={
          <>
            {canExport && (
              <>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => exportFile("excel")}
                  data-testid="inventory-export-excel-button"
                  className="rounded-sm"
                >
                  <FileXls size={16} className="mr-1.5" /> Excel
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => exportFile("pdf")}
                  data-testid="inventory-export-pdf-button"
                  className="rounded-sm"
                >
                  <FilePdf size={16} className="mr-1.5" /> PDF
                </Button>
              </>
            )}
            {canAdd && (
              <Button
                onClick={() => onOpen(null)}
                data-testid="inventory-add-button"
                className="rounded-sm bg-[var(--te-brand)] hover:bg-[var(--te-brand-hover)]"
              >
                <Plus size={16} className="mr-1.5" /> Yeni Envanter
              </Button>
            )}
          </>
        }
      />

      {/* Filters */}
      <div className="px-8 py-4 bg-white border-b border-[var(--te-border)] flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[240px] max-w-md">
          <MagnifyingGlass size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <Input
            placeholder="Ara: Kullanıcı, Marka, Seri No, IMEI…"
            value={filters.search}
            onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value }))}
            data-testid="inventory-search-input"
            className="pl-9 rounded-sm h-9"
          />
        </div>
        <Funnel size={14} className="text-slate-400" />
        <Select
          value={filters.company_id || "all"}
          onValueChange={(v) => setFilters((f) => ({ ...f, company_id: v === "all" ? "" : v }))}
        >
          <SelectTrigger className="w-[200px] h-9 rounded-sm" data-testid="inventory-company-filter">
            <SelectValue placeholder="Şirket" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Tüm şirketler</SelectItem>
            {companies.map((c) => (
              <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select
          value={filters.cihaz_cinsi || "all"}
          onValueChange={(v) => setFilters((f) => ({ ...f, cihaz_cinsi: v === "all" ? "" : v }))}
        >
          <SelectTrigger className="w-[180px] h-9 rounded-sm" data-testid="inventory-type-filter">
            <SelectValue placeholder="Cihaz Cinsi" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Tüm türler</SelectItem>
            {DEVICE_TYPES.map((t) => (
              <SelectItem key={t} value={t}>{t}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Table */}
      <div className="px-8 py-6">
        <div className="te-card overflow-hidden">
          <div className="overflow-x-auto max-h-[calc(100vh-280px)]">
            <table className="te-table" data-testid="inventory-table">
              <thead>
                <tr>
                  <th>Kullanıcı</th>
                  <th>Donanım ID</th>
                  <th>Cihaz</th>
                  <th>Şirket</th>
                  <th>Bölge</th>
                  <th>Marka-Model</th>
                  <th>Seri No</th>
                  <th>IMEI I</th>
                  <th>Fatura</th>
                  <th>Tedarikçi</th>
                  <th className="text-right">İşlem</th>
                </tr>
              </thead>
              <tbody>
                {loading && (
                  <tr><td colSpan={11} className="text-center py-10 text-slate-500">Yükleniyor…</td></tr>
                )}
                {!loading && items.length === 0 && (
                  <tr><td colSpan={11} className="text-center py-10 text-slate-500">Kayıt bulunamadı</td></tr>
                )}
                {items.map((i) => (
                  <tr key={i.id} data-testid={`inventory-row-${i.id}`}>
                    <td className="font-medium">{i.kullanici || "—"}</td>
                    <td className="font-mono text-xs">{i.donanim_id || "—"}</td>
                    <td>
                      {i.cihaz_cinsi ? (
                        <span className="px-2 py-0.5 text-[11px] uppercase tracking-wider font-semibold rounded-sm bg-blue-50 text-blue-700">
                          {i.cihaz_cinsi}
                        </span>
                      ) : "—"}
                    </td>
                    <td className="text-slate-600">{i.company_name || "—"}</td>
                    <td className="text-slate-600">{i.bolge || "—"}</td>
                    <td>{i.marka_model || "—"}</td>
                    <td className="font-mono text-xs">{i.seri_numarasi || "—"}</td>
                    <td className="font-mono text-xs">{i.imei_1 || "—"}</td>
                    <td className="font-mono text-xs text-slate-500">{i.fatura_tarihi || "—"}</td>
                    <td className="text-slate-600">{i.tedarikci || "—"}</td>
                    <td className="text-right">
                      <div className="flex items-center justify-end gap-1">
                        {canEdit && (
                          <button
                            onClick={() => onOpen(i)}
                            className="p-1.5 hover:bg-slate-100 rounded-sm text-slate-600 hover:text-blue-600 transition-colors"
                            data-testid={`inventory-edit-${i.id}`}
                            title="Düzenle"
                          >
                            <Pencil size={15} />
                          </button>
                        )}
                        {canDelete && (
                          <button
                            onClick={() => setDeleteId(i.id)}
                            className="p-1.5 hover:bg-red-50 rounded-sm text-slate-600 hover:text-red-600 transition-colors"
                            data-testid={`inventory-delete-${i.id}`}
                            title="Sil"
                          >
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

      {/* Form Dialog */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-3xl rounded-sm" data-testid="inventory-form-dialog">
          <DialogHeader>
            <DialogTitle className="font-display text-2xl">
              {editing ? "Envanter Düzenle" : "Yeni Envanter"}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={onSubmit} className="space-y-5">
            <Section title="Atama">
              <Field label="Kullanıcı" value={form.kullanici} onChange={(v) => setForm({ ...form, kullanici: v })} testId="form-kullanici" />
              <Field label="Kullanıcı ID" value={form.kullanici_id} onChange={(v) => setForm({ ...form, kullanici_id: v })} testId="form-kullanici-id" />
              <Field label="Donanım ID" value={form.donanim_id} onChange={(v) => setForm({ ...form, donanim_id: v })} testId="form-donanim-id" />
              <SelectField
                label="Cihaz Cinsi"
                value={form.cihaz_cinsi}
                options={DEVICE_TYPES}
                onChange={(v) => setForm({ ...form, cihaz_cinsi: v })}
                testId="form-cihaz-cinsi"
              />
              <SelectField
                label="Şirket"
                value={form.company_id}
                options={companies.map((c) => ({ value: c.id, label: c.name }))}
                onChange={(v) => setForm({ ...form, company_id: v })}
                testId="form-company"
              />
              <Field label="Bölge" value={form.bolge} onChange={(v) => setForm({ ...form, bolge: v })} testId="form-bolge" />
            </Section>

            <Section title="Cihaz Bilgileri">
              <Field label="Marka-Model" value={form.marka_model} onChange={(v) => setForm({ ...form, marka_model: v })} testId="form-marka-model" />
              <Field label="Seri Numarası" value={form.seri_numarasi} onChange={(v) => setForm({ ...form, seri_numarasi: v })} testId="form-seri" />
              <Field label="IMEI I" value={form.imei_1} onChange={(v) => setForm({ ...form, imei_1: v })} testId="form-imei1" />
              <Field label="IMEI II" value={form.imei_2} onChange={(v) => setForm({ ...form, imei_2: v })} testId="form-imei2" />
            </Section>

            <Section title="Tedarik & Lisans">
              <Field label="Fatura Tarihi" type="date" value={form.fatura_tarihi} onChange={(v) => setForm({ ...form, fatura_tarihi: v })} testId="form-fatura" />
              <Field label="Tedarikçi" value={form.tedarikci} onChange={(v) => setForm({ ...form, tedarikci: v })} testId="form-tedarikci" />
              <Field label="Windows Lisans" value={form.windows_lisans} onChange={(v) => setForm({ ...form, windows_lisans: v })} testId="form-windows" />
              <Field label="Office Lisans" value={form.office_lisans} onChange={(v) => setForm({ ...form, office_lisans: v })} testId="form-office" />
            </Section>

            <div>
              <label className="text-xs uppercase tracking-wider font-semibold text-slate-600 block mb-2">Açıklama</label>
              <Textarea
                value={form.aciklama}
                onChange={(e) => setForm({ ...form, aciklama: e.target.value })}
                rows={3}
                className="rounded-sm"
                data-testid="form-aciklama"
              />
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)} className="rounded-sm">İptal</Button>
              <Button type="submit" className="rounded-sm bg-[var(--te-brand)] hover:bg-[var(--te-brand-hover)]" data-testid="inventory-form-submit">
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
            <AlertDialogDescription>
              Bu envanter kaydı kalıcı olarak silinecek. Bu işlem geri alınamaz.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="rounded-sm">İptal</AlertDialogCancel>
            <AlertDialogAction onClick={onDelete} className="rounded-sm bg-red-600 hover:bg-red-700" data-testid="inventory-confirm-delete">
              Sil
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function Section({ title, children }) {
  return (
    <div>
      <div className="overline mb-3">{title}</div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">{children}</div>
    </div>
  );
}

function Field({ label, value, onChange, type = "text", testId }) {
  return (
    <div>
      <label className="text-xs font-medium text-slate-600 block mb-1.5">{label}</label>
      <Input
        type={type}
        value={value || ""}
        onChange={(e) => onChange(e.target.value)}
        className="rounded-sm h-9"
        data-testid={testId}
      />
    </div>
  );
}

function SelectField({ label, value, onChange, options, testId }) {
  const opts = options.map((o) => (typeof o === "string" ? { value: o, label: o } : o));
  return (
    <div>
      <label className="text-xs font-medium text-slate-600 block mb-1.5">{label}</label>
      <Select value={value || ""} onValueChange={onChange}>
        <SelectTrigger className="h-9 rounded-sm" data-testid={testId}>
          <SelectValue placeholder="Seçin…" />
        </SelectTrigger>
        <SelectContent>
          {opts.map((o) => (
            <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
