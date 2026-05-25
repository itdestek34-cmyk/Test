import React, { useEffect, useState } from "react";
import { PageHeader } from "@/components/Layout";
import api, { formatApiErrorDetail } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
import { Plus, Pencil, Trash, Buildings } from "@phosphor-icons/react";

export default function Companies() {
  const { hasPermission } = useAuth();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [name, setName] = useState("");
  const [deleteId, setDeleteId] = useState(null);

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await api.get("/companies");
      setItems(data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const canManage = hasPermission("companies:manage");

  const onSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editing) {
        await api.put(`/companies/${editing.id}`, { name });
        toast.success("Şirket güncellendi");
      } else {
        await api.post("/companies", { name });
        toast.success("Şirket eklendi");
      }
      setOpen(false);
      setName("");
      setEditing(null);
      load();
    } catch (e) {
      toast.error(formatApiErrorDetail(e.response?.data?.detail));
    }
  };

  const onDelete = async () => {
    try {
      await api.delete(`/companies/${deleteId}`);
      toast.success("Şirket silindi");
      setDeleteId(null);
      load();
    } catch (e) {
      toast.error(formatApiErrorDetail(e.response?.data?.detail));
    }
  };

  return (
    <div data-testid="companies-page">
      <PageHeader
        title="Şirketler"
        subtitle={`${items.length} şirket kayıtlı`}
        breadcrumbs={["Target Envanter", "Şirketler"]}
        actions={
          canManage && (
            <Button
              onClick={() => { setEditing(null); setName(""); setOpen(true); }}
              className="rounded-sm bg-[var(--te-brand)] hover:bg-[var(--te-brand-hover)]"
              data-testid="company-add-button"
            >
              <Plus size={16} className="mr-1.5" /> Yeni Şirket
            </Button>
          )
        }
      />

      <div className="px-8 py-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {loading && <div className="col-span-full text-sm text-slate-500">Yükleniyor…</div>}
        {!loading && items.map((c) => (
          <div key={c.id} className="te-card p-5 flex items-start justify-between gap-3" data-testid={`company-card-${c.id}`}>
            <div className="flex items-start gap-3 min-w-0">
              <div className="w-10 h-10 bg-blue-50 text-[var(--te-brand)] flex items-center justify-center rounded-sm shrink-0">
                <Buildings size={18} weight="duotone" />
              </div>
              <div className="min-w-0">
                <div className="font-semibold leading-tight">{c.name}</div>
                <div className="text-xs text-slate-500 mt-1 font-mono">
                  {new Date(c.created_at).toLocaleDateString("tr-TR")}
                </div>
              </div>
            </div>
            {canManage && (
              <div className="flex items-center gap-1 shrink-0">
                <button
                  onClick={() => { setEditing(c); setName(c.name); setOpen(true); }}
                  className="p-1.5 hover:bg-slate-100 rounded-sm text-slate-600 hover:text-blue-600"
                  data-testid={`company-edit-${c.id}`}
                >
                  <Pencil size={15} />
                </button>
                <button
                  onClick={() => setDeleteId(c.id)}
                  className="p-1.5 hover:bg-red-50 rounded-sm text-slate-600 hover:text-red-600"
                  data-testid={`company-delete-${c.id}`}
                >
                  <Trash size={15} />
                </button>
              </div>
            )}
          </div>
        ))}
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="rounded-sm max-w-md">
          <DialogHeader>
            <DialogTitle className="font-display text-2xl">
              {editing ? "Şirket Düzenle" : "Yeni Şirket"}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={onSubmit} className="space-y-4">
            <div>
              <label className="text-xs font-medium text-slate-600 block mb-1.5">Şirket Adı</label>
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                className="rounded-sm h-10"
                data-testid="company-name-input"
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)} className="rounded-sm">İptal</Button>
              <Button type="submit" className="rounded-sm bg-[var(--te-brand)] hover:bg-[var(--te-brand-hover)]" data-testid="company-form-submit">
                {editing ? "Güncelle" : "Kaydet"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!deleteId} onOpenChange={(v) => !v && setDeleteId(null)}>
        <AlertDialogContent className="rounded-sm">
          <AlertDialogHeader>
            <AlertDialogTitle>Şirket Silinsin Mi?</AlertDialogTitle>
            <AlertDialogDescription>
              Bu şirket silinecek. Bağlı envanter ve servis kayıtları boşa düşer.
            </AlertDialogDescription>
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
