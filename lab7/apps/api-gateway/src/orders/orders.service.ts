import { Injectable } from "@nestjs/common";
import type { CreateOrderBody, Order } from "@eventhub/contracts";
import { OrderNotFound } from "../common/problem/domain-errors";
import { env } from "../config/env";
import { assertSameRequest } from "./idempotency";
import { toOrder } from "./order.mapper";
import { OrdersRepository } from "./orders.repository";

export interface CreatedOrder {
  order: Order;
  // true - нічого не створювали, віддали попереднє
  replayed: boolean;
}

@Injectable()
export class OrdersService {
  constructor(private readonly _repo: OrdersRepository) {}

  async listOf(userId: string): Promise<Order[]> {
    return (await this._repo.listOf(userId)).map(toOrder);
  }

  async getOf(userId: string, orderId: string): Promise<Order> {
    const row = await this._repo.findOf(userId, orderId);
    if (!row) throw new OrderNotFound(orderId);

    return toOrder(row);
  }

  async cancel(userId: string, orderId: string): Promise<Order> {
    return toOrder(await this._repo.cancel(orderId, userId));
  }

  async create(
    userId: string,
    body: CreateOrderBody,
    key: string | undefined,
  ): Promise<CreatedOrder> {
    // Це НЕ захист, а лише економія на звичайному повторі. Захищає індекс у базі
    const known = key ? await this._replay(key, userId, body) : undefined;
    if (known) return known;

    try {
      const row = await this._repo.createWithHold({
        userId,
        eventId: body.eventId,
        seatIds: body.seatIds,
        holdMinutes: env.ORDER_HOLD_MINUTES,
        idempotencyKey: key ?? null,
      });

      return { order: toOrder(row), replayed: false };
    } catch (err) {
      // УВАГА: ловити тільки P2002 по ключу МАЛО. Паралельний двійник чекає на замку місця,
      // бачить count = 0 і падає з SeatsUnavailable, до індексу ключа він навіть не доходить.
      // Тому на будь-якій помилці дивимось, чи не створив замовлення наш двійник
      const twin = key ? await this._replay(key, userId, body) : undefined;
      if (twin) return twin;

      throw err;
    }
  }

  private async _replay(
    key: string,
    userId: string,
    body: CreateOrderBody,
  ): Promise<CreatedOrder | undefined> {
    const row = await this._repo.findByIdempotencyKey(key);
    if (!row) return undefined;

    assertSameRequest(row, userId, body);
    return { order: toOrder(row), replayed: true };
  }
}
