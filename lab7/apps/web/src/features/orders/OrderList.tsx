import { Link } from "react-router-dom";
import { useOrders } from "../auth/useAuth";
import { formatMoney, formatStartsAt } from "../catalog/formatters";
import { STATUS_TEXT } from "./orderStatus";

export function OrderList() {
  const orders = useOrders();

  if (orders.isPending) return <p className="status">Завантаження…</p>;
  if (orders.isError) return <p role="alert">Не вдалося завантажити замовлення</p>;
  if (orders.data.length === 0) return <p className="status">Замовлень поки немає.</p>;

  return (
    <ul className="event-list">
      {orders.data.map((order) => (
        <li key={order.id} className="card">
          <div>
            <Link to={`/orders/${order.id}`}>{order.eventTitle}</Link>
            <p>
              {formatStartsAt(order.createdAt)} · {STATUS_TEXT[order.status]} · місць:{" "}
              {order.items.length}
            </p>
          </div>
          <span>{formatMoney(order.total)}</span>
        </li>
      ))}
    </ul>
  );
}
