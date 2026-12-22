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
