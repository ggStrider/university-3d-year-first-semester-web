import { Injectable } from "@nestjs/common";
import type { Event } from "@eventhub/contracts";
import { Prisma } from "@prisma/client";
import { InvalidCursor } from "../common/problem/domain-errors";
import { PrismaService } from "../prisma/prisma.service";
import type { CursorPosition } from "./cursor";

export interface FindParams {
  city?: string;
  category?: Event["category"];
  from?: string; // YYYY-MM-DD, включно
  to?: string; // YYYY-MM-DD, включно
  q?: string; // частина назви
  after?: CursorPosition;
  limit: number;
}

type EventRow = Prisma.EventGetPayload<{ include: { venue: true } }>;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

@Injectable()
export class EventRepository {
  constructor(private readonly _prisma: PrismaService) {}

  async find(params: FindParams): Promise<Event[]> {
    const rows = await this._prisma.event.findMany({
      relationLoadStrategy: "join",
      where: buildWhere(params),
      // id - вторинний ключ, без нього курсор неоднозначний
      orderBy: [{ startsAt: "asc" }, { id: "asc" }],
      // на один більше, ніж просили - див. CatalogService.list
      take: params.limit + 1,
      include: { venue: true },
    });

    return rows.map(toEvent);
  }

  async byId(id: string): Promise<Event | undefined> {
    const row = await this._prisma.event.findUnique({
      relationLoadStrategy: "join",
      where: { id },
      include: { venue: true },
    });

    return row ? toEvent(row) : undefined;
  }
}

function buildWhere(params: FindParams): Prisma.EventWhereInput {
  const where: Prisma.EventWhereInput = {};

  if (params.city) {
    where.venue = { city: { equals: escapeLike(params.city), mode: "insensitive" } };
  }

  if (params.category) {
    where.category = params.category;
  }

  if (params.q) {
    where.title = { contains: escapeLike(params.q), mode: "insensitive" };
  }

  if (params.from || params.to) {
    where.startsAt = {
      gte: params.from ? new Date(`${params.from}T00:00:00Z`) : undefined,
      lt: params.to ? startOfNextDay(params.to) : undefined,
    };
  }

  if (params.after) {
    const { startsAt, id } = params.after;

    // Postgres не порівняє uuid зі сміттям і віддасть 500
    if (!UUID.test(id)) throw new InvalidCursor(id);

    where.OR = [
      { startsAt: { gt: new Date(startsAt) } },
      { startsAt: new Date(startsAt), id: { gt: id } },
    ];
  }

  return where;
}

// insensitive у Prisma - це ILIKE, тож % та _ треба екранувати
function escapeLike(value: string): string {
  return value.replace(/[\\%_]/g, "\\$&");
}

// "to" включно, тож верхня межа - строго менше за наступну добу
function startOfNextDay(date: string): Date {
  return new Date(Date.parse(`${date}T00:00:00Z`) + 24 * 60 * 60 * 1000);
}

// на масиві час був без мілісекунд, тримаємо той самий формат
function toIso(date: Date): string {
  return date.toISOString().replace(".000Z", "Z");
}

// Рядок таблиці - це не об'єкт домену
function toEvent(row: EventRow): Event {
  return {
    id: row.id,
    title: row.title,
    description: row.description ?? undefined,
    category: row.category,
    startsAt: toIso(row.startsAt),
    endsAt: row.endsAt ? toIso(row.endsAt) : undefined,
    venue: { id: row.venue.id, name: row.venue.name, city: row.venue.city },
    minPrice: { amount: row.minPriceCents, currency: row.currency.trim() as "UAH" },
    availableSeats: row.availableSeats,
  };
}
