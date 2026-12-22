import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useParams } from "react-router-dom";
import { titleOf } from "../../api/errors";
import { cancelOrder, fetchOrder } from "../../api/queries";
import { eventKeys, orderKeys } from "../../api/queryKeys";
import { ErrorState } from "../../components/States";
import { formatMoney } from "../catalog/formatters";
import { HoldTimer } from "./HoldTimer";
import { STATUS_TEXT } from "./orderStatus";

export function OrderPage() {
  const { orderId = "" } = useParams<{ orderId: string }>();
  const queryClient = useQueryClient();
  const order = useQuery({
    queryKey: orderKeys.detail(orderId),
    queryFn: () => fetchOrder(orderId),
  });

  const cancel = useMutation({
    mutationFn: () => cancelOrder(orderId),
    // і на успіх, і на 409: стан на сервері вже може бути іншим
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: orderKeys.all });
      void queryClient.invalidateQueries({ queryKey: eventKeys.all });
    },
  });

  if (order.isPending) return <p className="status">Завантаження…</p>;
  if (order.isError && !order.data)
    return <ErrorState error={order.error} onRetry={() => void order.refetch()} />;

  const { data } = order;

  return (
    <>
      <Link className="back" to="/orders">
        ← Мої замовлення
      </Link>

      <article className="card order">
        <h2>{data.eventTitle}</h2>
        <p>
          Статус: <strong>{STATUS_TEXT[data.status]}</strong>
        </p>
        {data.status === "PENDING" && <HoldTimer deadline={data.holdExpiresAt} />}

        <ul className="order__items">
          {data.items.map((item) => (
            <li key={item.seatId}>
              <span>
                Ряд {item.rowLabel}, місце {item.number}
              </span>
              <span>{formatMoney(item.price)}</span>
            </li>
          ))}
        </ul>

        <p className="order__total">Разом: {formatMoney(data.total)}</p>

        {cancel.isError && <p role="alert">{titleOf(cancel.error)}</p>}
        {data.status === "PENDING" && (
          <button type="button" disabled={cancel.isPending} onClick={() => cancel.mutate()}>
            Скасувати
          </button>
        )}
        <Link to={`/events/${data.eventId}`}>До події</Link>
      </article>
    </>
  );
}
