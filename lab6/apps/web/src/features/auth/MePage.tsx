import { formatMoney, formatStartsAt } from "../catalog/formatters";
import { GoogleAccount } from "./GoogleAccount";
import { useCurrentUser, useOrders, useSignOut } from "./useAuth";

export function MePage() {
  const { user, isPending } = useCurrentUser();
  const orders = useOrders();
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

      {orders.isPending && <p className="status">Завантаження…</p>}
      {orders.isError && <p role="alert">Не вдалося завантажити замовлення</p>}
      {orders.data?.length === 0 && <p className="status">Замовлень поки немає.</p>}

      <ul className="event-list">
        {orders.data?.map((order) => (
          <li key={order.id} className="card">
            <div>
              <strong>{formatStartsAt(order.createdAt)}</strong>
              <p>
                {order.status} · місць: {order.items.length}
              </p>
            </div>
            <span>{formatMoney(order.total)}</span>
          </li>
        ))}
      </ul>
    </>
  );
}
