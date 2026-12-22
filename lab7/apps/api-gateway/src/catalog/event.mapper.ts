import type { Event } from "@eventhub/contracts";
import type { Prisma } from "@prisma/client";

export type EventRow = Prisma.EventGetPayload<{ include: { venue: true } }>;

// на масиві час був без мілісекунд, тримаємо той самий формат
function toIso(date: Date): string {
  return date.toISOString().replace(".000Z", "Z");
}

// Рядок таблиці - це не об'єкт домену
export function toEvent(row: EventRow): Event {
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
