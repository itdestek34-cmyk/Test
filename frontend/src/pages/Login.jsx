import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { LockKey, User as UserIcon, Eye, EyeSlash } from "@phosphor-icons/react";

export default function Login() {
  const { login, user } = useAuth();
  const navigate = useNavigate();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPwd, setShowPwd] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  React.useEffect(() => {
    if (user) navigate("/", { replace: true });
  }, [user, navigate]);

  const onSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    const res = await login(username.trim(), password);
    setLoading(false);
    if (res.ok) {
      toast.success("Giriş başarılı");
      navigate("/", { replace: true });
    } else {
      setError(res.error);
      toast.error(res.error);
    }
  };

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-2">
      {/* Left: Form */}
      <div className="flex items-center justify-center px-8 py-12 bg-white">
        <div className="w-full max-w-md">
          <div className="mb-12">
            <div className="flex items-center gap-3 mb-8">
              <div className="w-11 h-11 bg-[var(--te-brand)] flex items-center justify-center text-white font-display text-xl">
                T
              </div>
              <div>
                <div className="font-display text-lg leading-tight">TARGET</div>
                <div className="text-[10px] uppercase tracking-[0.25em] text-slate-500">
                  Envanter Sistemi
                </div>
              </div>
            </div>
            <p className="overline mb-3">/ Erişim</p>
            <h1 className="font-display text-4xl sm:text-5xl leading-none tracking-tight">
              Sisteme<br />giriş yapın
            </h1>
            <p className="text-sm text-slate-500 mt-4 max-w-sm">
              Donanım envanteri, servis takibi ve şirket yönetimine erişmek için hesap bilgilerinizi giriniz.
            </p>
          </div>

          <form onSubmit={onSubmit} className="space-y-5" data-testid="login-form">
            <div>
              <label className="text-xs uppercase tracking-wider font-semibold text-slate-600 block mb-2">
                Kullanıcı Adı
              </label>
              <div className="relative">
                <UserIcon size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <Input
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="admin"
                  autoComplete="username"
                  required
                  data-testid="login-username-input"
                  className="pl-9 h-11 rounded-sm"
                />
              </div>
            </div>

            <div>
              <label className="text-xs uppercase tracking-wider font-semibold text-slate-600 block mb-2">
                Şifre
              </label>
              <div className="relative">
                <LockKey size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <Input
                  type={showPwd ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  autoComplete="current-password"
                  required
                  data-testid="login-password-input"
                  className="pl-9 pr-10 h-11 rounded-sm"
                />
                <button
                  type="button"
                  onClick={() => setShowPwd((s) => !s)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                  tabIndex={-1}
                  data-testid="login-toggle-password"
                >
                  {showPwd ? <EyeSlash size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            {error && (
              <div className="text-sm text-red-600 bg-red-50 border border-red-200 px-3 py-2 rounded-sm" data-testid="login-error">
                {error}
              </div>
            )}

            <Button
              type="submit"
              disabled={loading}
              data-testid="login-submit-button"
              className="w-full h-11 rounded-sm bg-[var(--te-brand)] hover:bg-[var(--te-brand-hover)] text-white font-semibold tracking-wide uppercase text-xs"
            >
              {loading ? "Giriş yapılıyor…" : "Giriş Yap →"}
            </Button>

            <div className="text-xs text-slate-500 pt-4 border-t border-[var(--te-border)]">
              <span className="font-medium text-slate-700">Varsayılan giriş:</span>{" "}
              <code className="font-mono text-slate-700">admin / admin</code>
            </div>
          </form>
        </div>
      </div>

      {/* Right: Visual */}
      <div className="hidden lg:flex login-pattern relative items-end p-12">
        <div className="relative z-10 text-white max-w-md">
          <div className="overline text-amber-300 mb-4">// 09 Şirket · Tam Kontrol</div>
          <h2 className="font-display text-4xl xl:text-5xl leading-[1.05] mb-4">
            Donanımdan<br />servise kadar<br />
            <span className="text-amber-300">tek panel.</span>
          </h2>
          <p className="text-sm text-slate-300 max-w-sm">
            Nexora, Target Bilişim, Hedef Grup ve diğer şirketlerin tüm envanteri rol bazlı yetkilendirmeyle güvende.
          </p>
        </div>
      </div>
    </div>
  );
}
