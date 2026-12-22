import { Injectable } from "@nestjs/common";
import type { Prisma } from "@prisma/client";
import type { Order } from "@eventhub/contracts";
import { OrderNotFound } from "../common/problem/domain-errors";
import { PrismaService } from "../prisma/prisma.service";

type OrderRow = Prisma.OrderGetPayload<{ include: { items: true } }>;

@Injectable()
export class OrdersService {
  constructor(private readonly _prisma: PrismaService) {}

  async listOf(userId: string): Promise<Order[]> {
    const rows = await this._prisma.order.findMany({
      where: { userId },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      include: { items: true },
    });

    return rows.map(toOrder);
  }

  async getOf(userId: string, orderId: string): Promise<Order> {
    // userId у самому where, а не перевірка після читання: чуже замовлення
    // для цього запиту просто не існує. Тому й 404, а не 403 -
    // за кодом 403 можна було б перебирати id й дізнаватись, що існує
    const row = await this._prisma.order.findFirst({
      where: { id: orderId, userId },
      include: { items: true },
    });

    if (!row) throw new OrderNotFound(orderId);

    return toOrder(row);
  }
}

function toOrder(row: OrderRow): Order {
  const items = row.items.map((item) => ({
    seatId: item.seatId,
    price: { amount: item.priceCents, currency: "UAH" as const },
  }));

  return {
    id: row.id,
    status: row.status,
    createdAt: row.createdAt.toISOString(),
    items,
    total: { amount: items.reduce((sum, item) => sum + item.price.amount, 0), currency: "UAH" },
  };
}
