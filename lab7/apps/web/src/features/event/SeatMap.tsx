import type { Seat } from "@eventhub/contracts";
import { formatMoney } from "../catalog/formatters";

interface Props {
  seats: Seat[];
  selected: ReadonlySet<string>;
  // місця, які щойно забрали з-під носа (409)
  lost: ReadonlySet<string>;
  onToggle: (seatId: string) => void;
}

export function SeatMap({ seats, selected, lost, onToggle }: Props) {
  const rows = new Map<string, Seat[]>();
  for (const seat of seats) rows.set(seat.rowLabel, [...(rows.get(seat.rowLabel) ?? []), seat]);

  return (
    <div className="seat-map">
      {[...rows].map(([rowLabel, row]) => (
        <div key={rowLabel} className="seat-map__row">
          <span className="seat-map__label">{rowLabel}</span>

          {row.map((seat) => (
            <button
              key={seat.id}
              type="button"
              className={lost.has(seat.id) ? "seat seat--lost" : "seat"}
              disabled={!seat.available}
              aria-pressed={selected.has(seat.id)}
              aria-label={`Ряд ${seat.rowLabel}, місце ${seat.number}, ${formatMoney(seat.price)}`}
              title={formatMoney(seat.price)}
              onClick={() => onToggle(seat.id)}
            >
              {seat.number}
            </button>
          ))}
        </div>
      ))}
    </div>
  );
}
