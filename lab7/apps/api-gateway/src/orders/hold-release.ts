import { OrderStatus, SeatStatus } from "@prisma/client";
import type { Prisma } from "@prisma/client";

/**
 * Повертає місця замовлення у продаж. Викликати тільки всередині транзакції
 * і тільки ПІСЛЯ того, як перехід стану замовлення вдався (count === 1)
 */
export async function releaseSeats(
  tx: Prisma.TransactionClient,
  orderId: string,
  eventId: string,
): Promise<void> {
  const items = await tx.orderItem.findMany({
    where: { orderId, releasedAt: null },
    select: { seatId: true },
  });
  if (items.length === 0) return;

  await tx.orderItem.updateMany({
    where: { orderId, releasedAt: null },
    data: { releasedAt: new Date() },
  });

  const released = await tx.seat.updateMany({
    where: { id: { in: items.map((i) => i.seatId).sort() }, status: SeatStatus.HELD },
    data: { status: SeatStatus.FREE, holdExpiresAt: null },
  });
  if (released.count === 0) return;

  // на released.count, а не на items.length: що не звільнили, те не повертаємо
  await tx.event.update({
    where: { id: eventId },
    data: { availableSeats: { increment: released.count } },
  });
}

/** PENDING -> EXPIRED. false - хтось встиг раніше, і місця чіпати НЕ МОЖНА */
export async function expireOrder(
  tx: Prisma.TransactionClient,
  order: { id: string; eventId: string },
): Promise<boolean> {
  const moved = await tx.order.updateMany({
    where: { id: order.id, status: OrderStatus.PENDING },
    data: { status: OrderStatus.EXPIRED },
  });
  if (moved.count === 0) return false;

  await releaseSeats(tx, order.id, order.eventId);
  return true;
}
