import { Injectable } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import type { Event } from "@eventhub/contracts";
import { toEvent } from "../catalog/event.mapper";
import { VenueNotFound } from "../common/problem/domain-errors";
import { PrismaService } from "../prisma/prisma.service";
import type { OwnerScope } from "./owner-scope";

/**
 * Третій рівень прав живе тут: власник - умова у WHERE кожного запиту.
 * Чужа подія для бази просто не існує
 */
@Injectable()
export class OrganizerRepository {
  constructor(private readonly _prisma: PrismaService) {}

  async list(scope: OwnerScope): Promise<Event[]> {
    const rows = await this._prisma.event.findMany({
      where: { ...scope },
      orderBy: [{ startsAt: "asc" }, { id: "asc" }],
      include: { venue: true },
    });

    return rows.map(toEvent);
  }

  async byId(eventId: string, scope: OwnerScope): Promise<Event | undefined> {
    const row = await this._prisma.event.findFirst({
      where: { id: eventId, ...scope },
      include: { venue: true },
    });

    return row ? toEvent(row) : undefined;
  }

  async create(data: Prisma.EventUncheckedCreateInput): Promise<Event> {
    try {
      return toEvent(await this._prisma.event.create({ data, include: { venue: true } }));
    } catch (err) {
      throw asVenueError(err, data.venueId);
    }
  }

  // updateMany, а не update: дозволяє додати власника в WHERE і повертає кількість рядків
  async update(
    eventId: string,
    scope: OwnerScope,
    data: Prisma.EventUncheckedUpdateManyInput,
  ): Promise<number> {
    try {
      const { count } = await this._prisma.event.updateMany({
        where: { id: eventId, ...scope },
        data,
      });

      return count;
    } catch (err) {
      throw asVenueError(err, String(data.venueId));
    }
  }
}

// P2003 - порушення зовнішнього ключа. Власник з токена, тож з тіла прийти міг лише майданчик
function asVenueError(err: unknown, venueId: string): unknown {
  if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2003") {
    return new VenueNotFound(venueId);
  }

  return err;
}
