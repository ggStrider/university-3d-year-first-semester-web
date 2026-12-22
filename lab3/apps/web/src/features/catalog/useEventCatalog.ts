import { useEffect, useState } from "react";
import type { Event } from "@eventhub/contracts";
import { api } from "../../api/client";

/**
 * Усі стани каталогу в одному місці.
 *
 * Дискримінантне об'єднання робить НЕМОЖЛИВИМИ стани на кшталт
 * «помилка й дані одночасно» — компілятор не дасть дістатись до events,
 * поки kind не звужено до "ready".
 *
 * Порожній каталог — це НЕ помилка і НЕ завантаження, тому в нього
 * окремий стан. Інакше користувач бачить порожню сторінку й тисне F5.
 */
export type CatalogState =
  | { kind: "loading" }
  | { kind: "error"; message: string }
  | { kind: "empty" }
  | { kind: "ready"; events: Event[] };

const PAGE_LIMIT = 20;

export function useEventCatalog(): CatalogState {
  const [state, setState] = useState<CatalogState>({ kind: "loading" });

  useEffect(() => {
    // Те саме, що відписатись від події в OnDestroy: якщо компонент
    // зник (або StrictMode змонтував його вдруге), старий запит скасовуємо,
    // щоб його відповідь не перезаписала свіжий стан.
    const controller = new AbortController();

    load(controller.signal).then((next) => {
      if (controller.signal.aborted) return;

      setState(next);
    });

    return () => controller.abort();
  }, []);

  return state;
}

async function load(signal: AbortSignal): Promise<CatalogState> {
  try {
    // openapi-fetch не кидає винятків на HTTP-помилках.
    // Замість цього повертає { data } АБО { error } — і TypeScript
    // не дасть звернутись до data, поки ви не перевірили error.
    const { data, error } = await api.GET("/events", {
      params: { query: { limit: PAGE_LIMIT } },
      signal,
    });

    // error має тип Problem — той самий, що описаний у специфікації
    if (error) return { kind: "error", message: error.title };

    if (data.items.length === 0) return { kind: "empty" };

    return { kind: "ready", events: data.items };
  } catch (e) {
    // Сюди потрапляє те, чого в контракті немає: мережа лягла,
    // мок-сервер не запущений, запит скасовано.
    // Скасований запит — не помилка, а штатне завершення: лог не засмічуємо.
    if (!signal.aborted) console.error("Не вдалося завантажити каталог:", e);

    return { kind: "error", message: "Немає зв'язку з сервером" };
  }
}
