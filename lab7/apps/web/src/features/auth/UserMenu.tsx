import { Link } from "react-router-dom";
import { useAuthReady } from "./AuthProvider";
import { useAccessToken, useCurrentUser, useSignOut } from "./useAuth";

export function UserMenu() {
  const ready = useAuthReady();
  const token = useAccessToken();
  const { user } = useCurrentUser();
  const signOut = useSignOut();

  // поки не знаємо, чи користувач увійшов, не блимаємо "Увійти"
  if (!ready) return null;

  if (!token) return <Link to="/login">Увійти</Link>;

  return (
    <div className="user-menu">
      {(user?.role === "ORGANIZER" || user?.role === "ADMIN") && (
        <Link to="/organizer">Кабінет організатора</Link>
      )}
      <Link to="/orders">Замовлення</Link>
      <Link to="/me">{user?.email ?? "Кабінет"}</Link>
      <button type="button" disabled={signOut.isPending} onClick={() => signOut.mutate(false)}>
        Вийти
      </button>
    </div>
  );
}
