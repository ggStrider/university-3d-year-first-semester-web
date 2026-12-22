/**
 * Доменні помилки. Навмисно НЕ NotFoundException з Nest: він коротший
 * і працює, але прив'язує домен до HTTP. Коли сервіс викличе обробник
 * події RabbitMQ, поняття «404» там не існує.
 */
export abstract class DomainError extends Error {
  constructor(message: string) {
    super(message);
    this.name = new.target.name;
  }
}

export class EventNotFound extends DomainError {
  constructor(readonly eventId: string) {
    super(`Подію ${eventId} не знайдено`);
  }
}

export class InvalidCursor extends DomainError {
  constructor(readonly cursor: string) {
    super("Курсор пошкоджений або виданий не цим сервером");
  }
}

export class EmailTaken extends DomainError {
  constructor() {
    super("Користувач із такою поштою вже є");
  }
}

// Одна помилка і на "немає такої пошти", і на "невірний пароль"
export class InvalidCredentials extends DomainError {
  constructor() {
    super("Невірна пошта або пароль");
  }
}

// Протермінований, підроблений, пошкоджений - клієнту однаково
export class Unauthenticated extends DomainError {
  constructor() {
    super("Потрібна автентифікація");
  }
}

// Немає, протермінований, відкликаний чи вже використаний - теж однаково
export class InvalidRefreshToken extends DomainError {
  constructor() {
    super("Сесія завершена, увійдіть знову");
  }
}

export class OrderNotFound extends DomainError {
  constructor(readonly orderId: string) {
    super(`Замовлення ${orderId} не знайдено`);
  }
}

export interface ValidationIssue {
  field: string;
  code: string;
  message: string;
}

export class RequestValidationFailed extends DomainError {
  constructor(readonly issues: ValidationIssue[]) {
    super("Запит не пройшов перевірку за схемою");
  }
}

export class Forbidden extends DomainError {
  constructor() {
    super("Недостатньо прав");
  }
}

// Відсутній не ресурс за адресою, а значення в тілі запиту, тому це 422, а не 404
export class VenueNotFound extends DomainError {
  constructor(readonly venueId: string) {
    super(`Майданчика ${venueId} не існує`);
  }
}

export class UserNotFound extends DomainError {
  constructor(readonly userId: string) {
    super(`Користувача ${userId} не знайдено`);
  }
}

export class OwnRoleChange extends DomainError {
  constructor() {
    super("Власну роль змінити не можна");
  }
}

export class OAuthNotConfigured extends DomainError {
  constructor() {
    super("Вхід через Google не налаштовано");
  }
}

export class OAuthStateMismatch extends DomainError {
  constructor() {
    super("Сеанс входу недійсний, спробуйте ще раз");
  }
}

export class OAuthCancelled extends DomainError {
  constructor() {
    super("Вхід через Google скасовано");
  }
}

export class OAuthExchangeFailed extends DomainError {
  constructor() {
    super("Google не підтвердив вхід");
  }
}

export class OAuthEmailNotVerified extends DomainError {
  constructor() {
    super("Пошта в Google не підтверджена");
  }
}

export class AccountExistsWithPassword extends DomainError {
  constructor() {
    super("Ця пошта вже зареєстрована з паролем");
  }
}

export class OAuthAlreadyLinked extends DomainError {
  constructor() {
    super("Google-акаунт уже прив'язаний");
  }
}

export class SeatsUnavailable extends DomainError {
  constructor(readonly seatIds: string[]) {
    super("Хтось випередив вас: ці місця вже зайняті");
  }
}

export class OrderStateConflict extends DomainError {
  constructor(readonly currentStatus: string) {
    super(`Замовлення вже не очікує оплати, поточний стан: ${currentStatus}`);
  }
}

export class IdempotencyKeyReused extends DomainError {
  constructor() {
    super("Цей ключ ідемпотентності вже використано з іншим запитом");
  }
}

export class TicketLimitExceeded extends DomainError {
  constructor(readonly limit: number) {
    super(`Не більше ${limit} квитків на одну подію в одні руки`);
  }
}
