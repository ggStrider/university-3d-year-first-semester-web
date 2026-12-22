import type { Order } from "@eventhub/contracts";
import type { OrderRow } from "./orders.repository";

export function toOrder(row: OrderRow): Order {
  return {
    id: row.id,
    eventId: row.eventId,
    eventTitle: row.event.title,
    status: row.status,
    total: { amount: row.totalCents, currency: "UAH" },
    holdExpiresAt: row.holdExpiresAt.toISOString(),
    createdAt: row.createdAt.toISOString(),
    items: row.items.map((item) => ({
      seatId: item.seatId,
      rowLabel: item.seat.rowLabel,
      number: item.seat.number,
      price: { amount: item.priceCents, currency: "UAH" },
    })),
  };
}
