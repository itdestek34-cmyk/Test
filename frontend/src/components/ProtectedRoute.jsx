import React from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";

export default function ProtectedRoute({ children, permission }) {
  const { user, loading, hasPermission } = useAuth();
  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen text-sm text-slate-500">
        Yükleniyor…
      </div>
    );
  }
  if (!user) return <Navigate to="/login" replace />;
  if (permission && !hasPermission(permission)) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen text-center px-6">
        <div className="font-display text-7xl text-slate-300">403</div>
        <h2 className="text-2xl font-bold mt-4">Erişim Reddedildi</h2>
        <p className="text-slate-500 mt-2 max-w-md">
          Bu sayfayı görüntülemek için gerekli yetkiye sahip değilsiniz. Lütfen yöneticinizle iletişime geçin.
        </p>
      </div>
    );
  }
  return children;
}
