import { Injectable } from "@nestjs/common";
import type { Event } from "@eventhub/contracts";
import { EVENTS } from "./seed";
import type { CursorPosition } from "./cursor";

export interface FindParams {
  city?: string;
  category?: string;
  from?: string; // YYYY-MM-DD, включно
  to?: string; // YYYY-MM-DD, включно
  after?: CursorPosition;
  limit: number;
}

// Сортування за (startsAt, id): id — вторинний ключ, без нього порядок
// подій з однаковим часом не визначений, а курсор — неоднозначний.
function byStartThenId(a: Event, b: Event): number {
  if (a.startsAt !== b.startsAt) return a.startsAt < b.startsAt ? -1 : 1;
  if (a.id !== b.id) return a.id < b.id ? -1 : 1;
  return 0;
}

// Початок наступної доби: "to" включно, тож верхня межа — строго менше за неї.
function startOfNextDay(date: string): string {
  const next = new Date(Date.parse(`${date}T00:00:00Z`) + 24 * 60 * 60 * 1000);
  return `${next.toISOString().slice(0, 10)}T00:00:00Z`;
}

@Injectable()
export class EventRepository {
  private readonly events: Event[] = [...EVENTS].sort(byStartThenId);

  // Методи async, хоча масив синхронний: у лабі 3 тут з'явиться Prisma,
  // і сигнатури (а з ними сервіс і його тести) міняти не доведеться.
  async find(params: FindParams): Promise<Event[]> {
    let rows = this.events;

    if (params.city) {
      const needle = params.city.toLocaleLowerCase("uk");
      rows = rows.filter((e) => e.venue.city.toLocaleLowerCase("uk") === needle);
    }

    if (params.category) {
      rows = rows.filter((e) => e.category === params.category);
    }

    // Порівнюємо рядки, а не new Date(): ISO-8601 в UTC має фіксовану ширину
    // полів, тож лексикографічний порядок збігається з хронологічним.
    if (params.from) {
      rows = rows.filter((e) => e.startsAt >= `${params.from}T00:00:00Z`);
    }

    if (params.to) {
      const limit = startOfNextDay(params.to);
      rows = rows.filter((e) => e.startsAt < limit);
    }

    if (params.after) {
      const { startsAt, id } = params.after;
      rows = rows.filter((e) => e.startsAt > startsAt || (e.startsAt === startsAt && e.id > id));
    }

    // На один рядок більше, ніж просили — див. CatalogService.list
    return rows.slice(0, params.limit + 1);
  }

  async byId(id: string): Promise<Event | undefined> {
    return this.events.find((e) => e.id === id);
  }
}
