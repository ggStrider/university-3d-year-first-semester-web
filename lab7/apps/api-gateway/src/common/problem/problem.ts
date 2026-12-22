import { HttpException } from "@nestjs/common";
import type { Problem } from "@eventhub/contracts";
import {
  EmailTaken,
  EventNotFound,
  InvalidCredentials,
  InvalidCursor,
  InvalidRefreshToken,
  OrderNotFound,
  RequestValidationFailed,
  Unauthenticated,
  AccountExistsWithPassword,
  Forbidden,
  OAuthAlreadyLinked,
  OAuthCancelled,
  OAuthEmailNotVerified,
  OAuthExchangeFailed,
  OAuthNotConfigured,
  OAuthStateMismatch,
  OwnRoleChange,
  UserNotFound,
  VenueNotFound,
  IdempotencyKeyReused,
  OrderStateConflict,
  SeatsUnavailable,
  TicketLimitExceeded,
} from "./domain-errors";

// Помилки, де відповідь не залежить від вмісту: клас -> тип, статус, заголовок
const SIMPLE = [
  [Forbidden, "forbidden", 403, "Недостатньо прав"],
  [UserNotFound, "not-found", 404, "Користувача не знайдено"],
  [OwnRoleChange, "own-role-change", 409, "Власну роль змінити не можна"],
  [VenueNotFound, "venue-not-found", 422, "Такого майданчика не існує"],
  [OAuthNotConfigured, "oauth-not-configured", 503, "Вхід через Google не налаштовано"],
  [OAuthStateMismatch, "oauth-state-mismatch", 401, "Сеанс входу недійсний, спробуйте ще раз"],
  [OAuthCancelled, "oauth-cancelled", 401, "Вхід через Google скасовано"],
  [OAuthExchangeFailed, "oauth-exchange-failed", 401, "Google не підтвердив вхід"],
  [OAuthEmailNotVerified, "oauth-email-not-verified", 403, "Пошта в Google не підтверджена"],
  [AccountExistsWithPassword, "account-exists", 409, "Ця пошта вже зареєстрована з паролем"],
  [OAuthAlreadyLinked, "oauth-already-linked", 409, "Google-акаунт уже прив'язаний"],
  [IdempotencyKeyReused, "idempotency-key-reused", 422, "Ключ ідемпотентності вже використано"],
] as const;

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

  if (err instanceof EmailTaken) {
    return {
      type: "/errors/email-taken",
      title: "Ця пошта вже зареєстрована",
      status: 409,
    };
  }

  if (err instanceof InvalidCredentials) {
    return {
      type: "/errors/invalid-credentials",
      title: "Невірна пошта або пароль",
      status: 401,
    };
  }

  if (err instanceof Unauthenticated) {
    return {
      type: "/errors/unauthenticated",
      title: "Потрібна автентифікація",
      status: 401,
    };
  }

  if (err instanceof InvalidRefreshToken) {
    return {
      type: "/errors/invalid-refresh-token",
      title: "Сесія завершена, увійдіть знову",
      status: 401,
    };
  }

  if (err instanceof OrderNotFound) {
    return {
      type: "/errors/not-found",
      title: "Замовлення не знайдено",
      status: 404,
    };
  }

  // seatIds - щоб фронтенд підсвітив саме ті місця, а не казав "щось пішло не так"
  if (err instanceof SeatsUnavailable) {
    return {
      type: "/errors/seats-unavailable",
      title: "Місця вже зайняті",
      status: 409,
      detail: err.message,
      seatIds: err.seatIds,
    };
  }

  if (err instanceof OrderStateConflict) {
    return {
      type: "/errors/order-state",
      title: "Замовлення вже не очікує оплати",
      status: 409,
      detail: err.message,
      currentStatus: err.currentStatus,
    };
  }

  if (err instanceof TicketLimitExceeded) {
    return {
      type: "/errors/ticket-limit",
      title: "Перевищено ліміт квитків",
      status: 409,
      detail: err.message,
    };
  }

  for (const [errorClass, slug, status, title] of SIMPLE) {
    if (err instanceof errorClass) return { type: `/errors/${slug}`, title, status };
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
