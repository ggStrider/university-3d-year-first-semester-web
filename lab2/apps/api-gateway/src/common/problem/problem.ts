import { HttpException } from "@nestjs/common";
import type { Problem } from "@eventhub/contracts";
import { EventNotFound, InvalidCursor, RequestValidationFailed } from "./domain-errors";

// Форма відповіді — це Problem зі специфікації, а не рукописний інтерфейс.
export type ProblemBody = Problem;

/**
 * Чиста функція «помилка → problem+json».
 * Нічого не знає про запит і відповідь, тож тестується без Nest і без сервера.
 */
export function toProblem(err: unknown): ProblemBody {
  if (err instanceof RequestValidationFailed) {
    return {
      type: "/errors/invalid-query",
      title: "Некоректний параметр запиту",
      status: 400,
      detail: err.issues.map((i) => `${i.field}: ${i.message}`).join("; "),
      errors: err.issues,
    };
  }

  if (err instanceof InvalidCursor) {
    return {
      type: "/errors/invalid-cursor",
      title: "Некоректний курсор",
      status: 400,
      detail: err.message,
    };
  }

  if (err instanceof EventNotFound) {
    return {
      type: "/errors/not-found",
      title: "Подію не знайдено",
      status: 404,
      detail: err.message,
    };
  }

  // Помилки самого Nest (неіснуючий маршрут, зламаний JSON тощо)
  if (err instanceof HttpException) {
    const status = err.getStatus();

    if (status === 404) {
      return { type: "/errors/not-found", title: "Ресурс не знайдено", status };
    }

    return { type: "/errors/http", title: err.message, status };
  }

  // 500 БЕЗ деталей: стектрейс іде в лог, а не в тіло відповіді.
  // Інакше віддаємо назовні структуру свого коду.
  return { type: "about:blank", title: "Внутрішня помилка сервера", status: 500 };
}
