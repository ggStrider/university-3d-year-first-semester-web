import { OrderStatus } from "@prisma/client";
import type { Prisma } from "@prisma/client";
import { TicketLimitExceeded } from "../common/problem/domain-errors";

export const MAX_TICKETS_PER_EVENT = 4;

/**
 * Умова охоплює кілька рядків, тому в WHERE одного UPDATE вона не влазить.
 * Рядок користувача тут - це замок: два замовлення однієї людини стають у чергу,
 * друге рахує квитки вже ПІСЛЯ коміту першого.
 *
 * Викликати тільки всередині транзакції і тільки ПІСЛЯ резерву місць.
 * Якщо поставити замок на початок, 50 запитів одного користувача підуть по черзі,
 * і race:test перестане перевіряти гонку за місце
 */
export async function assertTicketLimit(
  tx: Prisma.TransactionClient,
  userId: string,
  eventId: string,
  requested: number,
): Promise<void> {
  // NO KEY: не заважаємо вставкам, які лише посилаються на користувача
  await tx.$queryRaw`SELECT 1 FROM "User" WHERE "id" = ${userId}::uuid FOR NO KEY UPDATE`;

  const owned = await tx.orderItem.count({
    where: {
      releasedAt: null,
      order: { userId, eventId, status: { in: [OrderStatus.PENDING, OrderStatus.PAID] } },
    },
  });

  if (owned + requested > MAX_TICKETS_PER_EVENT)
    throw new TicketLimitExceeded(MAX_TICKETS_PER_EVENT);
}
