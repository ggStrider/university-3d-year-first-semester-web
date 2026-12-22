import { Injectable } from "@nestjs/common";
import { CatalogService } from "../catalog/catalog.service";
import { env } from "../config/env";

// Поки без користувачів, тому один спільний список у пам'яті:
// після перезапуску бекенду він порожній
@Injectable()
export class FavoritesService {
  private readonly _eventIds = new Set<string>();

  constructor(private readonly _catalog: CatalogService) {}

  list(): string[] {
    return [...this._eventIds];
  }

  async add(eventId: string): Promise<void> {
    this.failIfRequested();

    // кине EventNotFound, якщо такої події немає
    await this._catalog.getOne(eventId);
    this._eventIds.add(eventId);
  }

  remove(eventId: string): void {
    this.failIfRequested();
    this._eventIds.delete(eventId);
  }

  private failIfRequested(): void {
    if (env.FAVORITES_FAIL === "1") {
      throw new Error("FAVORITES_FAIL=1: навмисна помилка");
    }
  }
}
