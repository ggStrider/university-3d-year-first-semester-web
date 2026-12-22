import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { createOrder, fetchSeatMap } from "../../api/queries";
import { eventKeys, orderKeys } from "../../api/queryKeys";
import { ErrorState } from "../../components/States";
import { BuyPanel } from "./BuyPanel";
import { SeatMap } from "./SeatMap";

const NOTHING: ReadonlySet<string> = new Set();

export function SeatPicker({ eventId }: { eventId: string }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [selected, setSelected] = useState<ReadonlySet<string>>(NOTHING);
  const [lost, setLost] = useState<ReadonlySet<string>>(NOTHING);

  const map = useQuery({
    queryKey: eventKeys.seats(eventId),
    queryFn: () => fetchSeatMap(eventId),
  });

  function refresh(): void {
    // карта, сама подія (змінився availableSeats) і список замовлень
    void queryClient.invalidateQueries({ queryKey: eventKeys.seats(eventId) });
    void queryClient.invalidateQueries({ queryKey: eventKeys.detail(eventId) });
    void queryClient.invalidateQueries({ queryKey: orderKeys.all });
  }

  const order = useMutation({
    mutationFn: createOrder,
    onSuccess: (created) => {
      refresh();
      void navigate(`/orders/${created.id}`);
    },
    onError: (error) => {
      const taken = new Set((error as { seatIds?: string[] }).seatIds ?? []);
      setLost(taken);
      // чужі місця з вибору прибираємо, решта лишається обраною
      setSelected((current) => new Set([...current].filter((id) => !taken.has(id))));
      refresh();
    },
  });

  if (map.isPending) return <p className="status">Завантажуємо місця…</p>;
  if (map.isError && !map.data)
    return <ErrorState error={map.error} onRetry={() => void map.refetch()} />;
  if (map.data.seats.length === 0) return <p className="status">Ця подія без нумерованих місць.</p>;

  // вибране, яке встигло стати зайнятим, у замовлення не потрапляє
  const chosen = map.data.seats.filter((seat) => selected.has(seat.id) && seat.available);

  function toggle(seatId: string): void {
    setSelected((current) => {
      const next = new Set(current);
      if (!next.delete(seatId)) next.add(seatId);
      return next;
    });
  }

  function buy(): void {
    setLost(NOTHING);
    order.mutate({
      eventId,
      seatIds: chosen.map((seat) => seat.id),
      // ключ народжується САМЕ ТУТ: один на одне натискання, повтори після 401 його не міняють
      idempotencyKey: crypto.randomUUID(),
    });
  }

  return (
    <section>
      <h3 className="section-title">Оберіть місця</h3>
      <SeatMap
        seats={map.data.seats}
        selected={new Set(chosen.map((s) => s.id))}
        lost={lost}
        onToggle={toggle}
      />
      <BuyPanel chosen={chosen} error={order.error} isPending={order.isPending} onBuy={buy} />
    </section>
  );
}
