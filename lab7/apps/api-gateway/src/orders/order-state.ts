import { OrderStatus } from "@prisma/client";

/**
 * PENDING ──оплата──────────▶ PAID ──повернення──▶ REFUNDED
 *    ├──скасував користувач─▶ CANCELLED
 *    └──минув TTL───────────▶ EXPIRED
 */
export const ALLOWED_TRANSITIONS: Readonly<Record<OrderStatus, readonly OrderStatus[]>> = {
  [OrderStatus.PENDING]: [OrderStatus.PAID, OrderStatus.CANCELLED, OrderStatus.EXPIRED],
  [OrderStatus.PAID]: [OrderStatus.REFUNDED],
  [OrderStatus.CANCELLED]: [],
  [OrderStatus.EXPIRED]: [],
  [OrderStatus.REFUNDED]: [],
};

/** З яких станів можна потрапити в `to`. Саме цей список іде у WHERE */
export function sourcesOf(to: OrderStatus): OrderStatus[] {
  return Object.values(OrderStatus).filter((from) => ALLOWED_TRANSITIONS[from].includes(to));
}
