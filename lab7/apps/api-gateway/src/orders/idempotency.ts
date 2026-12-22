import type { CreateOrderBody } from "@eventhub/contracts";
import { IdempotencyKeyReused } from "../common/problem/domain-errors";
import type { OrderRow } from "./orders.repository";

/** Чи можна віддати наявне замовлення у відповідь на повтор з тим самим ключем */
export function assertSameRequest(row: OrderRow, userId: string, body: CreateOrderBody): void {
  // ключ унікальний ГЛОБАЛЬНО: без цієї перевірки чужим ключем читалось би чуже замовлення
  if (row.userId !== userId) throw new IdempotencyKeyReused();
  if (row.eventId !== body.eventId) throw new IdempotencyKeyReused();

  const saved = row.items
    .map((i) => i.seatId)
    .sort()
    .join();
  if (saved !== [...body.seatIds].sort().join()) throw new IdempotencyKeyReused();
}
