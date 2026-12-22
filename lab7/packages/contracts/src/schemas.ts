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

// organizerId тут навмисно немає: власник береться з токена, а зайве поле zod відкидає
const eventFields = {
  title: z.string().trim().min(3).max(200),
  description: z.string().trim().max(2000).nullable(),
  category: eventCategory,
  startsAt: z.string().datetime({ offset: true }),
  endsAt: z.string().datetime({ offset: true }).nullable(),
  venueId: uuidLike,
  minPriceCents: z.number().int().min(0).max(100_000_000),
  availableSeats: z.number().int().min(0).max(1_000_000),
};

// Порівнюємо лише коли прийшли обидві дати
function endsAfterStart(body: {
  startsAt?: string | undefined;
  endsAt?: string | null | undefined;
}): boolean {
  if (!body.startsAt || !body.endsAt) return true;

  return Date.parse(body.endsAt) > Date.parse(body.startsAt);
}

const ENDS_AFTER_START = { message: "Кінець має бути пізніше за початок", path: ["endsAt"] };

export const createEventBody = z
  .object({
    ...eventFields,
    description: eventFields.description.optional(),
    endsAt: eventFields.endsAt.optional(),
  })
  .refine(endsAfterStart, ENDS_AFTER_START);
export type CreateEventBody = z.infer<typeof createEventBody>;

export const updateEventBody = z
  .object(eventFields)
  .partial()
  .refine((body) => Object.keys(body).length > 0, { message: "Немає жодного поля для зміни" })
  .refine(endsAfterStart, ENDS_AFTER_START);
export type UpdateEventBody = z.infer<typeof updateEventBody>;

export const userIdParam = z.object({
  userId: uuidLike,
});

export const changeRoleBody = z.object({
  role: z.enum(["USER", "ORGANIZER", "ADMIN"]),
});
export type ChangeRoleBody = z.infer<typeof changeRoleBody>;

// ─── Замовлення (тиждень 7) ──────────────────────────────────────────────
export const createOrderBody = z.object({
  eventId: uuidLike,
  seatIds: z
    .array(uuidLike)
    .min(1, "Оберіть хоча б одне місце")
    .max(10, "Не більше десяти місць за раз")
    // [A, A] інакше впало б як "місце зайняте", хоча помилка в запиті
    .refine((ids) => new Set(ids).size === ids.length, {
      message: "Одне й те саме місце вказано двічі",
    }),
});
export type CreateOrderBody = z.infer<typeof createOrderBody>;

export const idempotencyKey = z.string().trim().min(8).max(200);
