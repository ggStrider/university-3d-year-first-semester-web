import { Injectable } from "@nestjs/common";
import { OrderStatus, SeatStatus } from "@prisma/client";
import type { Prisma } from "@prisma/client";
import {
  EventNotFound,
  OrderNotFound,
  OrderStateConflict,
  SeatsUnavailable,
} from "../common/problem/domain-errors";
import { isSeatAvailable } from "../common/seats/seat-availability";
import { PrismaService } from "../prisma/prisma.service";
import { expireOrder, releaseSeats } from "./hold-release";
import { sourcesOf } from "./order-state";
import { assertTicketLimit } from "./ticket-limit";

export const ORDER_INCLUDE = {
  event: { select: { title: true } },
  items: {
    include: { seat: { select: { rowLabel: true, number: true } } },
    orderBy: [{ seat: { rowLabel: "asc" } }, { seat: { number: "asc" } }],
  },
} satisfies Prisma.OrderInclude;

export type OrderRow = Prisma.OrderGetPayload<{ include: typeof ORDER_INCLUDE }>;

export interface CreateOrderInput {
  userId: string;
  eventId: string;
  seatIds: string[];
  holdMinutes: number;
  idempotencyKey: string | null;
}

@Injectable()
export class OrdersRepository {
  constructor(private readonly _prisma: PrismaService) {}

  listOf(userId: string): Promise<OrderRow[]> {
    return this._prisma.order.findMany({
      where: { userId },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      include: ORDER_INCLUDE,
    });
  }

  findOf(userId: string, orderId: string): Promise<OrderRow | null> {
    // userId у самому where: чуже замовлення для цього запиту просто не існує
    return this._prisma.order.findFirst({ where: { id: orderId, userId }, include: ORDER_INCLUDE });
  }

  findByIdempotencyKey(idempotencyKey: string): Promise<OrderRow | null> {
    return this._prisma.order.findUnique({ where: { idempotencyKey }, include: ORDER_INCLUDE });
  }

  async createWithHold(input: CreateOrderInput): Promise<OrderRow> {
    // Однаковий порядок у всіх запитів. Без нього [A12, A13] і [A13, A12] ловлять deadlock
    const seatIds = [...input.seatIds].sort();

    // Прострочені резерви на ці місця закриваємо окремими транзакціями ДО основної:
    // всередині вона б спершу замкнула Event, потім Seat - зворотний порядок, тобто deadlock
    await this._expire(
      { items: { some: { seatId: { in: seatIds }, releasedAt: null } } },
      seatIds.length,
    );

    return this._prisma.$transaction(
      async (tx) => {
        const now = new Date();
        const holdExpiresAt = new Date(now.getTime() + input.holdMinutes * 60_000);

        const event = await tx.event.findUnique({
          where: { id: input.eventId },
          select: { id: true },
        });
        if (!event) throw new EventNotFound(input.eventId);

        // Резерв одним атомарним UPDATE. Умова стоїть у WHERE, а не в if перед ним.
        // eventId не зайвий: seatIds прислав клієнт, там може бути місце чужої події
        const held = await tx.seat.updateMany({
          where: { id: { in: seatIds }, eventId: input.eventId, status: SeatStatus.FREE },
          data: { status: SeatStatus.HELD, holdExpiresAt },
        });

        // updateMany НЕ кидає, коли зачепив менше рядків. Без цього if буде 201 на пів замовлення
        if (held.count !== seatIds.length) {
          // виняток усередині $transaction і є ROLLBACK, руками нічого не відкочуємо
          throw new SeatsUnavailable(
            await this._whichAreTaken(tx, seatIds, input.eventId, holdExpiresAt),
          );
        }

        await assertTicketLimit(tx, input.userId, input.eventId, seatIds.length);

        // ціни з бази: сума від браузера - це побажання, а не факт
        const seats = await tx.seat.findMany({
          where: { id: { in: seatIds } },
          select: { id: true, priceCents: true },
        });

        // { decrement }, а не "прочитав у JS, відняв, записав": так оновлення не губляться
        await tx.event.update({
          where: { id: input.eventId },
          data: { availableSeats: { decrement: seatIds.length } },
        });

        return tx.order.create({
          data: {
            userId: input.userId,
            eventId: input.eventId,
            status: OrderStatus.PENDING,
            totalCents: seats.reduce((sum, seat) => sum + seat.priceCents, 0),
            holdExpiresAt,
            idempotencyKey: input.idempotencyKey,
            items: { create: seats.map((s) => ({ seatId: s.id, priceCents: s.priceCents })) },
          },
          include: ORDER_INCLUDE,
        });
      },
      { timeout: 10_000, maxWait: 5_000 },
    );
  }

  async cancel(orderId: string, userId: string): Promise<OrderRow> {
    return this._prisma.$transaction(async (tx) => {
      const order = await tx.order.findFirst({
        where: { id: orderId, userId },
        select: { eventId: true, status: true },
      });
      if (!order) throw new OrderNotFound(orderId);

      // перехід теж атомарний: два паралельні скасування дадуть count 1 і 0
      const moved = await tx.order.updateMany({
        where: { id: orderId, userId, status: { in: sourcesOf(OrderStatus.CANCELLED) } },
        data: { status: OrderStatus.CANCELLED },
      });
      if (moved.count === 0) {
        const fresh = await tx.order.findUnique({
          where: { id: orderId },
          select: { status: true },
        });
        throw new OrderStateConflict(fresh?.status ?? order.status);
      }

      await releaseSeats(tx, orderId, order.eventId);

      return tx.order.findUniqueOrThrow({ where: { id: orderId }, include: ORDER_INCLUDE });
    });
  }

  sweepExpired(batch: number): Promise<number> {
    return this._expire({}, batch);
  }

  /** Кожне замовлення - своя коротка транзакція: не тримаємо сотні рядків разом */
  private async _expire(filter: Prisma.OrderWhereInput, batch: number): Promise<number> {
    const stale = await this._prisma.order.findMany({
      where: { ...filter, status: OrderStatus.PENDING, holdExpiresAt: { lt: new Date() } },
      orderBy: { holdExpiresAt: "asc" },
      take: batch,
      select: { id: true, eventId: true },
    });

    let expired = 0;
    for (const order of stale) {
      const done = await this._prisma.$transaction((tx) => expireOrder(tx, order));
      if (done) expired += 1;
    }

    return expired;
  }

  private async _whichAreTaken(
    tx: Prisma.TransactionClient,
    seatIds: string[],
    eventId: string,
    ourHold: Date,
  ): Promise<string[]> {
    const seats = await tx.seat.findMany({
      where: { id: { in: seatIds }, eventId },
      select: { id: true, status: true, holdExpiresAt: true },
    });

    // місця, які щойно взяли МИ (ще не відкочені), зайнятими не вважаються
    const free = new Set(
      seats
        .filter(
          (s) => s.holdExpiresAt?.getTime() === ourHold.getTime() || isSeatAvailable(s, new Date()),
        )
        .map((s) => s.id),
    );

    return seatIds.filter((id) => !free.has(id));
  }
}
