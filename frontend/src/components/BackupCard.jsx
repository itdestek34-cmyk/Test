import React, { useRef, useState } from "react";
import api, { API, formatApiErrorDetail } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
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
import { DownloadSimple, UploadSimple, FloppyDisk, Warning } from "@phosphor-icons/react";

export default function BackupCard() {
  const { user, logout } = useAuth();
  const fileRef = useRef(null);
  const [pendingFile, setPendingFile] = useState(null);
  const [downloading, setDownloading] = useState(false);
  const [restoring, setRestoring] = useState(false);

  if (user?.role !== "admin") return null;

  const onDownload = async () => {
    setDownloading(true);
    try {
      const token = localStorage.getItem("te_token");
      const res = await fetch(`${API}/backup/download`, {
        headers: { Authorization: `Bearer ${token}` },
        credentials: "include",
      });
      if (!res.ok) {
        const j = await res.json().catch(() => ({ detail: "Hata" }));
        toast.error(formatApiErrorDetail(j.detail));
        return;
      }
      const blob = await res.blob();
      const ts = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
      const link = document.createElement("a");
      link.href = URL.createObjectURL(blob);
      link.download = `target_envanter_backup_${ts}.db`;
      link.click();
      URL.revokeObjectURL(link.href);
      toast.success("Yedek indirildi");
    } catch (e) {
      toast.error("Yedek indirilemedi");
    } finally {
      setDownloading(false);
    }
  };

  const onFilePick = (e) => {
    const f = e.target.files?.[0];
    if (f) setPendingFile(f);
    e.target.value = "";
  };

  const onConfirmRestore = async () => {
    if (!pendingFile) return;
    setRestoring(true);
    try {
      const fd = new FormData();
      fd.append("file", pendingFile);
      const token = localStorage.getItem("te_token");
      const res = await fetch(`${API}/backup/restore`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        credentials: "include",
        body: fd,
      });
      if (!res.ok) {
        const j = await res.json().catch(() => ({ detail: "Hata" }));
        toast.error(formatApiErrorDetail(j.detail));
        return;
      }
      toast.success("Veritabanı geri yüklendi. Yeniden giriş yapılıyor…");
      setPendingFile(null);
      setTimeout(async () => {
        await logout();
        window.location.href = "/login";
      }, 1500);
    } catch (e) {
      toast.error("Geri yükleme başarısız");
    } finally {
      setRestoring(false);
    }
  };

  return (
    <div className="te-card p-6" data-testid="backup-card">
      <div className="flex items-center gap-2 mb-3">
        <FloppyDisk size={18} weight="duotone" className="text-[var(--te-brand)]" />
        <div className="overline">Veritabanı</div>
      </div>
      <h3 className="font-display text-xl mb-1">Yedekleme & Geri Yükleme</h3>
      <p className="text-sm text-slate-500 mb-4">
        Tüm veritabanını (kullanıcılar, şirketler, envanter, servis, log kayıtları) tek bir <code className="font-mono text-xs">.db</code> dosyası olarak indirin veya geri yükleyin.
      </p>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-4">
        <Button
          onClick={onDownload}
          disabled={downloading}
          className="rounded-sm bg-[var(--te-brand)] hover:bg-[var(--te-brand-hover)] h-11 justify-start"
          data-testid="backup-download-button"
        >
          <DownloadSimple size={18} className="mr-2" />
          {downloading ? "İndiriliyor…" : "Yedek İndir (.db)"}
        </Button>
        <Button
          onClick={() => fileRef.current?.click()}
          variant="outline"
          className="rounded-sm h-11 justify-start border-amber-300 text-amber-800 hover:bg-amber-50"
          data-testid="backup-restore-button"
        >
          <UploadSimple size={18} className="mr-2" />
          Yedekten Geri Yükle
        </Button>
        <input
          ref={fileRef}
          type="file"
          accept=".db"
          onChange={onFilePick}
          className="hidden"
          data-testid="backup-file-input"
        />
      </div>

      <div className="text-xs text-slate-500 bg-amber-50 border border-amber-200 px-3 py-2 rounded-sm flex items-start gap-2">
        <Warning size={14} className="text-amber-600 shrink-0 mt-0.5" />
        <div>
          <strong>İpucu:</strong> Cloud'dan On-Premise'e geçiş yapmadan önce yedek indirin.
          Geri yükleme tüm mevcut verileri değiştirir; mevcut DB otomatik olarak <code className="font-mono">.before_restore_*</code> olarak yedeklenir.
        </div>
      </div>

      <AlertDialog open={!!pendingFile} onOpenChange={(v) => !v && setPendingFile(null)}>
        <AlertDialogContent className="rounded-sm">
          <AlertDialogHeader>
            <AlertDialogTitle>Veritabanı Geri Yüklensin Mi?</AlertDialogTitle>
            <AlertDialogDescription>
              <strong>{pendingFile?.name}</strong> dosyası yüklenecek ve mevcut tüm veriler değiştirilecek. Bu işlem geri alınamaz. Devam etmek istediğinize emin misiniz?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="rounded-sm">İptal</AlertDialogCancel>
            <AlertDialogAction
              onClick={onConfirmRestore}
              disabled={restoring}
              className="rounded-sm bg-red-600 hover:bg-red-700"
              data-testid="backup-confirm-restore"
            >
              {restoring ? "Yükleniyor…" : "Evet, Geri Yükle"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
