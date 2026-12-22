import { z } from "zod";

// UUID нашого домену — версії 7 (сортовані за часом).
// z.string().uuid() їх ВІДХИЛЯЄ: його регулярний вираз вимагає версію 1–5.
// Тому перевіряємо форму, а не версію.
const uuidLike = z
  .string()
  .regex(
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,
    "Очікується ідентифікатор у форматі UUID",
  );

// Значення мають збігатися з EventCategory в openapi.yaml.
// Так, це дублювання двох джерел правди — див. домашнє завдання лаби 2.
const eventCategory = z.enum(["concert", "theatre", "sport", "conference", "festival"]);

export const listEventsQuery = z.object({
  city: z.string().trim().min(1).optional(),
  category: eventCategory.optional(),
  from: z.string().date().optional(),
  to: z.string().date().optional(),
  q: z.string().trim().min(1).max(100).optional(),
  cursor: z.string().min(1).optional(),
  // Дані з рядка запиту — завжди рядки. Без coerce схема відхилила б навіть
  // коректне ?limit=20, а на ?limit=потяг перетворення дасть 400, а не NaN.
  limit: z.coerce.number().int().min(1).max(50).default(20),
});
export type ListEventsQuery = z.infer<typeof listEventsQuery>;

export const eventIdParam = z.object({
  eventId: uuidLike,
});
export type EventIdParam = z.infer<typeof eventIdParam>;

// toLowerCase на межі: інакше Student@Example.com і student@example.com
// стали б двома різними користувачами
const email = z.string().trim().toLowerCase().email().max(254);

// max(128) - не забаганка: Argon2 навмисно повільний, а пароль на мегабайт
// перетворив би кожну спробу входу на навантаження, що кладе сервер
export const registerBody = z.object({
  email,
  password: z.string().min(10).max(128),
});
export type RegisterBody = z.infer<typeof registerBody>;

// На вході довжину знизу не перевіряємо: правила пароля могли змінитись
// після реєстрації, а відповідь має бути однаковою для всіх помилок
export const loginBody = z.object({
  email,
  password: z.string().min(1).max(128),
});
export type LoginBody = z.infer<typeof loginBody>;

export const orderIdParam = z.object({
  orderId: uuidLike,
});
export type OrderIdParam = z.infer<typeof orderIdParam>;
