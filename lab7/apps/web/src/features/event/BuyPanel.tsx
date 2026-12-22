import type { Seat } from "@eventhub/contracts";
import { Link, useLocation } from "react-router-dom";
import { titleOf } from "../../api/errors";
import { useAccessToken } from "../auth/useAuth";
import { formatMoney } from "../catalog/formatters";

interface Props {
  chosen: Seat[];
  error: unknown;
  isPending: boolean;
  onBuy: () => void;
}

export function BuyPanel({ chosen, error, isPending, onBuy }: Props) {
  const token = useAccessToken();
  const location = useLocation();
  const total = chosen.reduce((sum, seat) => sum + seat.price.amount, 0);
  const detail = (error as { detail?: string } | null)?.detail;

  return (
    <div className="card buy-panel">
      <div>
        <strong>Обрано місць: {chosen.length}</strong>
        <p>Разом: {formatMoney({ amount: total, currency: "UAH" })}</p>
        {error !== null && (
          <p role="alert">
            {titleOf(error)}
            {detail ? `. ${detail}` : ""}
          </p>
        )}
      </div>

      {token ? (
        // disabled - лише зручність. Від подвійного замовлення захищає ключ на бекенді
        <button type="button" disabled={chosen.length === 0 || isPending} onClick={onBuy}>
          {isPending ? "Оформлюємо…" : "Замовити"}
        </button>
      ) : (
        <Link to="/login" state={{ from: location.pathname }}>
          Увійдіть, щоб замовити
        </Link>
      )}
    </div>
  );
}
