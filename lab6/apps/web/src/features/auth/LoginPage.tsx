import { useState } from "react";
import type { FormEvent } from "react";
import { Navigate, useLocation, useSearchParams } from "react-router-dom";
import { titleOf } from "../../api/errors";
import type { AuthMode } from "../../api/queries";
import { useAuthReady } from "./AuthProvider";
import { oauthErrorText } from "./oauthErrors";
import { useAccessToken, useSignIn } from "./useAuth";

export function LoginPage() {
  const ready = useAuthReady();
  const token = useAccessToken();
  const location = useLocation();
  const signIn = useSignIn();
  const [searchParams] = useSearchParams();
  const oauthError = oauthErrorText(searchParams.get("oauthError"));

  const [mode, setMode] = useState<AuthMode>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const from = (location.state as { from?: string } | null)?.from ?? "/me";
  const isLogin = mode === "login";

  // Після входу токен з'являється, і цей редірект сам веде туди, звідки нас вигнали
  if (ready && token) return <Navigate to={from} replace />;

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    signIn.mutate({ mode, email, password });
  }

  function toggleMode() {
    setMode(isLogin ? "register" : "login");
    signIn.reset();
  }

  return (
    <form className="auth-form" onSubmit={handleSubmit}>
      <h2>{isLogin ? "Вхід" : "Реєстрація"}</h2>

      <label>
        Пошта
        <input
          type="email"
          required
          maxLength={254}
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
      </label>

      <label>
        Пароль
        <input
          type="password"
          required
          // правило довжини лише при реєстрації: на вході воно видало б, який пароль правильний
          minLength={isLogin ? 1 : 10}
          maxLength={128}
          autoComplete={isLogin ? "current-password" : "new-password"}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
      </label>

      {!isLogin && <small>Щонайменше 10 символів.</small>}

      {oauthError && !signIn.isError && <p role="alert">{oauthError}</p>}
      {signIn.isError && <p role="alert">{titleOf(signIn.error)}</p>}

      <button type="submit" disabled={signIn.isPending}>
        {isLogin ? "Увійти" : "Зареєструватися"}
      </button>

      {/* посилання, а не fetch: це перехід браузера на сторінку згоди Google і назад */}
      <a className="google-button" href={`${import.meta.env.VITE_API_URL}/auth/google`}>
        Увійти через Google
      </a>

      <button type="button" className="auth-form__switch" onClick={toggleMode}>
        {isLogin ? "Немає акаунта? Зареєструватися" : "Вже є акаунт? Увійти"}
      </button>
    </form>
  );
}
