import { InvalidCursor } from "../common/problem/domain-errors";

export interface CursorPosition {
  startsAt: string;
  id: string;
}

/**
 * Курсор — це позиція в сортуванні, закодована в base64url.
 * Для клієнта він НЕПРОЗОРИЙ: щойно хтось почне його розбирати,
 * ми більше не зможемо змінити ключ сортування, не зламавши клієнтів.
 *
 * Пара (startsAt, id), а не самий startsAt: startsAt не унікальний,
 * і курсор лише за датою або загубить подію, або віддасть її двічі.
 * Саме це обґрунтовано в ADR-0001.
 */
export function encodeCursor(pos: CursorPosition): string {
  return Buffer.from(`${pos.startsAt}|${pos.id}`, "utf8").toString("base64url");
}

export function decodeCursor(raw: string): CursorPosition {
  // Buffer.from не кидає на сміттєвий base64 — він мовчки викидає
  // невалідні символи. Тому справжня перевірка йде нижче, по формі результату.
  const decoded = Buffer.from(raw, "base64url").toString("utf8");

  const parts = decoded.split("|");
  const startsAt = parts[0];
  const id = parts[1];

  if (parts.length !== 2 || !startsAt || !id) throw new InvalidCursor(raw);
  if (Number.isNaN(Date.parse(startsAt))) throw new InvalidCursor(raw);

  return { startsAt, id };
}
