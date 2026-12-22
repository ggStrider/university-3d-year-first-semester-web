// Публічне обличчя пакета. Усі інші пакети імпортують типи звідси,
// а не з ./generated напряму — так шлях до згенерованого файлу
// лишається деталлю реалізації, яку можна змінити без правок у споживачах.

export type { paths, components } from "./generated/schema";

import type { components } from "./generated/schema";

// Зручні псевдоніми: у компонентах пишемо Event, а не
// components["schemas"]["Event"] — читабельніше і коротше.
// Жодного рукописного типу тут немає: кожен рядок — це посилання
// на те, що вивела машина зі специфікації.
export type Event = components["schemas"]["Event"];
export type EventCategory = components["schemas"]["EventCategory"];
export type EventPage = components["schemas"]["EventPage"];
export type VenueSummary = components["schemas"]["VenueSummary"];
export type Money = components["schemas"]["Money"];
export type Problem = components["schemas"]["Problem"];
export type Role = components["schemas"]["Role"];
export type User = components["schemas"]["User"];
export type AuthResponse = components["schemas"]["AuthResponse"];
export type RegisterRequest = components["schemas"]["RegisterRequest"];
export type LoginRequest = components["schemas"]["LoginRequest"];
export type Order = components["schemas"]["Order"];
export type OrderStatus = components["schemas"]["OrderStatus"];
export type OrderItem = components["schemas"]["OrderItem"];
export type CreateOrderRequest = components["schemas"]["CreateOrderRequest"];
export type Seat = components["schemas"]["Seat"];
export type SeatMap = components["schemas"]["SeatMap"];
export type CreateEventRequest = components["schemas"]["CreateEventRequest"];
export type UpdateEventRequest = components["schemas"]["UpdateEventRequest"];
export type ChangeRoleRequest = components["schemas"]["ChangeRoleRequest"];
export type LinkedProviders = components["schemas"]["LinkedProviders"];

// Схеми — це вже код, що виконується (на відміну від типів вище).
// Саме тому пакет тепер збирається в dist, а не віддає .ts напряму.
export * from "./schemas";
