import React from "react";
import { NavLink, useNavigate, Outlet } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import {
  House,
  Devices,
  Wrench,
  Buildings,
  UsersThree,
  ListMagnifyingGlass,
  Gear,
  SignOut,
  CaretRight,
} from "@phosphor-icons/react";

const NAV_ITEMS = [
  { to: "/", label: "Pano", icon: House, exact: true },
  { to: "/envanter", label: "Envanter", icon: Devices, permission: "inventory:view" },
  { to: "/servis", label: "Servis", icon: Wrench, permission: "service:view" },
  { to: "/sirketler", label: "Şirketler", icon: Buildings },
  { to: "/kullanicilar", label: "Kullanıcılar", icon: UsersThree, adminOnly: true },
  { to: "/loglar", label: "Log Kayıtları", icon: ListMagnifyingGlass, permission: "logs:view" },
  { to: "/ayarlar", label: "Ayarlar", icon: Gear },
];

export default function Layout() {
  const { user, logout, hasPermission } = useAuth();
  const navigate = useNavigate();

  const visibleItems = NAV_ITEMS.filter((item) => {
    if (item.adminOnly) return user?.role === "admin";
    if (item.permission) return hasPermission(item.permission);
    return true;
  });

  const onLogout = async () => {
    await logout();
    navigate("/login");
  };

  return (
    <div className="min-h-screen flex bg-[var(--te-bg)]">
      {/* Sidebar */}
      <aside className="w-64 bg-white border-r border-[var(--te-border)] flex flex-col sticky top-0 h-screen" data-testid="main-sidebar">
        <div className="px-6 py-6 border-b border-[var(--te-border)]">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 bg-[var(--te-brand)] flex items-center justify-center text-white font-display text-lg">
              T
            </div>
            <div>
              <div className="font-display text-base leading-tight">TARGET</div>
              <div className="text-[10px] uppercase tracking-[0.2em] text-slate-500">Envanter Sistemi</div>
            </div>
          </div>
        </div>

        <nav className="flex-1 py-4 overflow-y-auto">
          {visibleItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.exact}
                data-testid={`nav-${item.to.replace("/", "") || "home"}`}
                className={({ isActive }) => `te-nav ${isActive ? "active" : ""}`}
              >
                <Icon size={18} weight="duotone" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="border-t border-[var(--te-border)] p-4">
          <div className="flex items-center gap-3 px-2 mb-3">
            <div className="w-8 h-8 rounded-full bg-slate-900 text-white flex items-center justify-center font-display text-sm">
              {(user?.full_name || user?.username || "U").charAt(0).toUpperCase()}
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-sm font-medium truncate">{user?.full_name || user?.username}</div>
              <div className="text-[11px] uppercase tracking-wider text-slate-500">
                {user?.role === "admin" ? "Yönetici" : "Kullanıcı"}
              </div>
            </div>
          </div>
          <button
            onClick={onLogout}
            data-testid="logout-button"
            className="w-full flex items-center justify-center gap-2 text-sm py-2 px-3 border border-[var(--te-border)] rounded-sm hover:bg-slate-50 transition-colors"
          >
            <SignOut size={16} />
            Çıkış Yap
          </button>
        </div>
      </aside>

      {/* Main */}
      <main className="flex-1 overflow-x-hidden">
        <Outlet />
      </main>
    </div>
  );
}

export function PageHeader({ title, subtitle, actions, breadcrumbs }) {
  return (
    <div className="border-b border-[var(--te-border)] bg-white px-8 py-6">
      {breadcrumbs && (
        <div className="flex items-center gap-2 text-xs text-slate-500 mb-2">
          {breadcrumbs.map((b, i) => (
            <React.Fragment key={i}>
              {i > 0 && <CaretRight size={10} />}
              <span>{b}</span>
            </React.Fragment>
          ))}
        </div>
      )}
      <div className="flex items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl">{title}</h1>
          {subtitle && <p className="text-sm text-slate-500 mt-1">{subtitle}</p>}
        </div>
        {actions && <div className="flex items-center gap-2">{actions}</div>}
      </div>
    </div>
  );
}
