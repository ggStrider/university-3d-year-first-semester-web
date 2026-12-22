import { Injectable } from "@nestjs/common";
import type { Event, EventPage, ListEventsQuery, SeatMap } from "@eventhub/contracts";
import { EventNotFound } from "../common/problem/domain-errors";
import { decodeCursor, encodeCursor } from "./cursor";
import { EventRepository } from "./event.repository";
import { SeatRepository } from "./seat.repository";

/**
 * Тут лише рішення домену. Жодного HTTP: цей самий сервіс у майбутньому
 * викликатиметься з воркера черги й обробника події брокера, де немає
 * ні запитів, ні кодів статусу.
 */
@Injectable()
export class CatalogService {
  constructor(
    private readonly repo: EventRepository,
    private readonly _seats: SeatRepository,
  ) {}

  async list(query: ListEventsQuery): Promise<EventPage> {
    const after = query.cursor ? decodeCursor(query.cursor) : undefined;

    const rows = await this.repo.find({
      city: query.city,
      category: query.category,
      from: query.from,
      to: query.to,
      q: query.q,
      after,
      limit: query.limit,
    });

    // Репозиторій віддає на один рядок більше за limit: якщо зайвий є —
    // наступна сторінка існує. Альтернатива — окремий COUNT(*), тобто
    // другий запит до бази на кожне гортання.
    const hasMore = rows.length > query.limit;
    const items = hasMore ? rows.slice(0, query.limit) : rows;
    const last = items.at(-1);

    // nextCursor: null — це відповідь, а не помилка: «сторінок більше немає».
    return {
      items,
      nextCursor: hasMore && last ? encodeCursor(last) : null,
    };
  }

  async seatMap(eventId: string): Promise<SeatMap> {
    // спершу подія: порожній список місць - нормально (фестиваль без нумерації)
    await this.getOne(eventId);

    return { eventId, seats: await this._seats.ofEvent(eventId) };
  }

  async getOne(eventId: string): Promise<Event> {
    const event = await this.repo.byId(eventId);
    if (!event) throw new EventNotFound(eventId);

    return event;
  }
}
