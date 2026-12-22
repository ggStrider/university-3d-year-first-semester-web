import { Navigate, useLocation } from "react-router-dom";
import type { ReactNode } from "react";
import { useAuthReady } from "./AuthProvider";
import { useAccessToken } from "./useAuth";

/**
 * Не захищає даних, лише прибирає зайвий екран. Справжня перевірка на сервері,
 * у JwtAuthGuard: хто знає адресу API, звернеться до неї напряму.
 */
export function RequireAuth({ children }: { children: ReactNode }) {
  const ready = useAuthReady();
  const token = useAccessToken();
  const location = useLocation();

  if (!ready) return <p className="status">Перевіряємо сесію…</p>;

  if (!token) return <Navigate to="/login" replace state={{ from: location.pathname }} />;

  return children;
}
