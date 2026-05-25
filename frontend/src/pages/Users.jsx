import React, { useEffect, useState } from "react";
import { PageHeader } from "@/components/Layout";
import api, { formatApiErrorDetail } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Switch } from "@/components/ui/switch";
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
import { Plus, Pencil, Trash, ShieldCheck } from "@phosphor-icons/react";

const PERMISSION_GROUPS = [
  {
    label: "Envanter",
    perms: [
      { key: "inventory:view", label: "Görüntüleme" },
      { key: "inventory:add", label: "Ekleme" },
      { key: "inventory:edit", label: "Düzenleme" },
      { key: "inventory:delete", label: "Silme" },
    ],
  },
  {
    label: "Servis",
    perms: [
      { key: "service:view", label: "Görüntüleme" },
      { key: "service:add", label: "Ekleme" },
      { key: "service:edit", label: "Düzenleme" },
      { key: "service:delete", label: "Silme" },
    ],
  },
  {
    label: "Yönetim",
    perms: [
      { key: "companies:manage", label: "Şirket Yönetimi" },
      { key: "users:manage", label: "Kullanıcı Yönetimi" },
      { key: "logs:view", label: "Log Görüntüleme" },
      { key: "export:use", label: "Dışa Aktarma" },
    ],
  },
];

const EMPTY = {
  username: "",
  full_name: "",
  email: "",
  password: "",
  role: "user",
  permissions: ["inventory:view"],
  company_ids: [],
  is_active: true,
};

export default function Users() {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState([]);
  const [companies, setCompanies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [deleteId, setDeleteId] = useState(null);

  const load = async () => {
    setLoading(true);
    try {
      const [u, c] = await Promise.all([api.get("/users"), api.get("/companies")]);
      setUsers(u.data);
      setCompanies(c.data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const onOpen = (u) => {
    if (u) {
      setEditing(u);
      setForm({
        username: u.username,
        full_name: u.full_name || "",
        email: u.email || "",
        password: "",
        role: u.role,
        permissions: u.permissions || [],
        company_ids: u.company_ids || [],
        is_active: u.is_active,
      });
    } else {
      setEditing(null);
      setForm(EMPTY);
    }
    setOpen(true);
  };

  const togglePerm = (perm) => {
    setForm((f) => ({
      ...f,
      permissions: f.permissions.includes(perm)
        ? f.permissions.filter((p) => p !== perm)
        : [...f.permissions, perm],
    }));
  };

  const toggleCompany = (id) => {
    setForm((f) => ({
      ...f,
      company_ids: f.company_ids.includes(id)
        ? f.company_ids.filter((c) => c !== id)
        : [...f.company_ids, id],
    }));
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editing) {
        const payload = { ...form };
        if (!payload.password) delete payload.password;
        await api.put(`/users/${editing.id}`, payload);
        toast.success("Kullanıcı güncellendi");
      } else {
        await api.post("/users", form);
        toast.success("Kullanıcı oluşturuldu");
      }
      setOpen(false);
      load();
    } catch (e) {
      toast.error(formatApiErrorDetail(e.response?.data?.detail));
    }
  };

  const onDelete = async () => {
    try {
      await api.delete(`/users/${deleteId}`);
      toast.success("Kullanıcı silindi");
      setDeleteId(null);
      load();
    } catch (e) {
      toast.error(formatApiErrorDetail(e.response?.data?.detail));
    }
  };

  return (
    <div data-testid="users-page">
      <PageHeader
        title="Kullanıcılar"
        subtitle={`${users.length} kullanıcı`}
        breadcrumbs={["Target Envanter", "Kullanıcılar"]}
        actions={
          <Button
            onClick={() => onOpen(null)}
            className="rounded-sm bg-[var(--te-brand)] hover:bg-[var(--te-brand-hover)]"
            data-testid="user-add-button"
          >
            <Plus size={16} className="mr-1.5" /> Yeni Kullanıcı
          </Button>
        }
      />

      <div className="px-8 py-6">
        <div className="te-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="te-table">
              <thead>
                <tr>
                  <th>Kullanıcı</th>
                  <th>Ad Soyad</th>
                  <th>E-posta</th>
                  <th>Rol</th>
                  <th>Şirketler</th>
                  <th>Yetkiler</th>
                  <th>Durum</th>
                  <th className="text-right">İşlem</th>
                </tr>
              </thead>
              <tbody>
                {loading && (<tr><td colSpan={8} className="text-center py-10 text-slate-500">Yükleniyor…</td></tr>)}
                {users.map((u) => (
                  <tr key={u.id} data-testid={`user-row-${u.id}`}>
                    <td className="font-medium font-mono">{u.username}</td>
                    <td>{u.full_name || "—"}</td>
                    <td className="text-slate-600">{u.email || "—"}</td>
                    <td>
                      <span className={`px-2 py-0.5 text-[11px] uppercase tracking-wider font-semibold rounded-sm ${u.role === "admin" ? "bg-blue-50 text-blue-700" : "bg-slate-100 text-slate-700"}`}>
                        {u.role === "admin" ? "Yönetici" : "Kullanıcı"}
                      </span>
                    </td>
                    <td className="text-slate-600 text-xs">{u.company_ids.length} şirket</td>
                    <td className="text-slate-600 text-xs">{u.role === "admin" ? "Tümü" : `${u.permissions.length} yetki`}</td>
                    <td>
                      {u.is_active ? (
                        <span className="text-emerald-600 text-xs font-semibold">● Aktif</span>
                      ) : (
                        <span className="text-slate-400 text-xs font-semibold">○ Pasif</span>
                      )}
                    </td>
                    <td className="text-right">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => onOpen(u)}
                          className="p-1.5 hover:bg-slate-100 rounded-sm text-slate-600 hover:text-blue-600"
                          data-testid={`user-edit-${u.id}`}
                        >
                          <Pencil size={15} />
                        </button>
                        {u.id !== currentUser?.id && (
                          <button
                            onClick={() => setDeleteId(u.id)}
                            className="p-1.5 hover:bg-red-50 rounded-sm text-slate-600 hover:text-red-600"
                            data-testid={`user-delete-${u.id}`}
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

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-3xl rounded-sm max-h-[92vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="font-display text-2xl flex items-center gap-2">
              <ShieldCheck size={22} weight="duotone" className="text-[var(--te-brand)]" />
              {editing ? "Kullanıcı Düzenle" : "Yeni Kullanıcı"}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={onSubmit} className="space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-medium text-slate-600 block mb-1.5">Kullanıcı Adı *</label>
                <Input
                  value={form.username}
                  onChange={(e) => setForm({ ...form, username: e.target.value })}
                  required
                  disabled={!!editing}
                  className="rounded-sm h-9"
                  data-testid="user-form-username"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-slate-600 block mb-1.5">
                  {editing ? "Yeni Şifre (boşsa değişmez)" : "Şifre *"}
                </label>
                <Input
                  type="password"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  required={!editing}
                  className="rounded-sm h-9"
                  data-testid="user-form-password"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-slate-600 block mb-1.5">Ad Soyad</label>
                <Input
                  value={form.full_name}
                  onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                  className="rounded-sm h-9"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-slate-600 block mb-1.5">E-posta</label>
                <Input
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="rounded-sm h-9"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-slate-600 block mb-1.5">Rol</label>
                <Select value={form.role} onValueChange={(v) => setForm({ ...form, role: v })}>
                  <SelectTrigger className="h-9 rounded-sm" data-testid="user-form-role"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="user">Standart Kullanıcı</SelectItem>
                    <SelectItem value="admin">Yönetici (Tam Yetki)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="flex items-end gap-3">
                <div className="flex-1">
                  <label className="text-xs font-medium text-slate-600 block mb-1.5">Durum</label>
                  <div className="flex items-center gap-3 h-9">
                    <Switch checked={form.is_active} onCheckedChange={(v) => setForm({ ...form, is_active: v })} />
                    <span className="text-sm">{form.is_active ? "Aktif" : "Pasif"}</span>
                  </div>
                </div>
              </div>
            </div>

            {form.role !== "admin" && (
              <>
                <div>
                  <div className="overline mb-2">Erişebileceği Şirketler</div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 p-3 border border-[var(--te-border)] rounded-sm bg-slate-50">
                    {companies.map((c) => (
                      <label key={c.id} className="flex items-center gap-2 cursor-pointer text-sm">
                        <Checkbox
                          checked={form.company_ids.includes(c.id)}
                          onCheckedChange={() => toggleCompany(c.id)}
                          data-testid={`user-form-company-${c.id}`}
                        />
                        <span>{c.name}</span>
                      </label>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="overline mb-2">Yetkiler</div>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3 p-3 border border-[var(--te-border)] rounded-sm bg-slate-50">
                    {PERMISSION_GROUPS.map((g) => (
                      <div key={g.label}>
                        <div className="text-xs font-semibold text-slate-700 mb-2">{g.label}</div>
                        <div className="space-y-1.5">
                          {g.perms.map((p) => (
                            <label key={p.key} className="flex items-center gap-2 cursor-pointer text-sm">
                              <Checkbox
                                checked={form.permissions.includes(p.key)}
                                onCheckedChange={() => togglePerm(p.key)}
                                data-testid={`user-form-perm-${p.key}`}
                              />
                              <span>{p.label}</span>
                            </label>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            )}

            {form.role === "admin" && (
              <div className="p-4 bg-blue-50 border border-blue-200 rounded-sm text-sm text-blue-900">
                <strong>Yönetici rolü:</strong> Tüm şirketleri ve yetkileri otomatik olarak alır.
              </div>
            )}

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)} className="rounded-sm">İptal</Button>
              <Button type="submit" className="rounded-sm bg-[var(--te-brand)] hover:bg-[var(--te-brand-hover)]" data-testid="user-form-submit">
                {editing ? "Güncelle" : "Oluştur"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!deleteId} onOpenChange={(v) => !v && setDeleteId(null)}>
        <AlertDialogContent className="rounded-sm">
          <AlertDialogHeader>
            <AlertDialogTitle>Kullanıcı Silinsin Mi?</AlertDialogTitle>
            <AlertDialogDescription>Bu kullanıcı kalıcı olarak silinecek.</AlertDialogDescription>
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
