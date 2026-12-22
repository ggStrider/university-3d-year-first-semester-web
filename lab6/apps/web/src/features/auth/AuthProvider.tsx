import { createContext, useContext, useEffect, useState } from "react";
import type { ReactNode } from "react";
import { refreshAccessToken } from "../../api/client";

// ready - перша спроба отримати токен через refresh-cookie вже завершилась.
// До цього не знаємо, чи користувач увійшов, і RequireAuth не має його вигнати на /login
const AuthReadyContext = createContext(false);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);

  // Після F5 токена в пам'яті немає. Тихо беремо новий, поки користувач нічого не помітив
  useEffect(() => {
    let cancelled = false;

    void refreshAccessToken().finally(() => {
      if (!cancelled) setReady(true);
    });

    return () => {
      cancelled = true;
    };
  }, []);

  return <AuthReadyContext value={ready}>{children}</AuthReadyContext>;
}

export function useAuthReady(): boolean {
  return useContext(AuthReadyContext);
}
