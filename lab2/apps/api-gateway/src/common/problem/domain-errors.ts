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
