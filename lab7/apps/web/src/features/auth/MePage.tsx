import { formatStartsAt } from "../catalog/formatters";
import { OrderList } from "../orders/OrderList";
import { GoogleAccount } from "./GoogleAccount";
import { useCurrentUser, useSignOut } from "./useAuth";

export function MePage() {
  const { user, isPending } = useCurrentUser();
  const signOut = useSignOut();

  if (isPending || !user) return <p className="status">Завантаження…</p>;

  return (
    <>
      <article className="card profile">
        <div>
          <h2>{user.email}</h2>
          <p>Роль: {user.role}</p>
          <p>З нами з {formatStartsAt(user.createdAt)}</p>
        </div>

        <div className="profile__actions">
          <button type="button" disabled={signOut.isPending} onClick={() => signOut.mutate(false)}>
            Вийти
          </button>
          {/* токени на інших пристроях діятимуть ще до 15 хвилин, див. ADR-005 */}
          <button type="button" disabled={signOut.isPending} onClick={() => signOut.mutate(true)}>
            Вийти з усіх пристроїв
          </button>
        </div>
      </article>

      <GoogleAccount />

      <h3 className="section-title">Мої замовлення</h3>

      <OrderList />
    </>
  );
}
