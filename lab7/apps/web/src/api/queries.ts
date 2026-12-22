import type {
  AuthResponse,
  Event,
  EventPage,
  LinkedProviders,
  LoginRequest,
  Order,
  SeatMap,
  RegisterRequest,
  UpdateEventRequest,
  User,
} from "@eventhub/contracts";
import { api } from "./client";

export interface CatalogFilters {
  city?: string | undefined;
  from?: string | undefined;
  q?: string | undefined;
}

// 10 подій у сидах = дві сторінки, гортання видно
export const PAGE_SIZE = 6;

export async function fetchEvents(
  filters: CatalogFilters,
  cursor?: string | undefined,
): Promise<EventPage> {
  const { data, error } = await api.GET("/events", {
    params: {
      query: {
        ...(filters.city ? { city: filters.city } : {}),
        ...(filters.from ? { from: filters.from } : {}),
        ...(filters.q ? { q: filters.q } : {}),
        ...(cursor ? { cursor } : {}),
        limit: PAGE_SIZE,
      },
    },
  });

  // openapi-fetch повертає помилку значенням, а Query бачить лише викинуту
  if (error) throw error;

  return data;
}

export async function fetchEvent(eventId: string): Promise<Event> {
  const { data, error } = await api.GET("/events/{eventId}", {
    params: { path: { eventId } },
  });

  if (error) throw error;

  return data;
}

export async function fetchFavorites(): Promise<string[]> {
  const { data, error } = await api.GET("/favorites");

  if (error) throw error;

  return data.eventIds;
}

export async function saveFavorite(eventId: string, isFavorite: boolean): Promise<void> {
  const options = { params: { path: { eventId } } };

  const { error } = isFavorite
    ? await api.PUT("/favorites/{eventId}", options)
    : await api.DELETE("/favorites/{eventId}", options);

  if (error) throw error;
}

export type AuthMode = "login" | "register";

export async function signIn(
  mode: AuthMode,
  body: RegisterRequest | LoginRequest,
): Promise<AuthResponse> {
  const { data, error } =
    mode === "login"
      ? await api.POST("/auth/login", { body })
      : await api.POST("/auth/register", { body });

  if (error) throw error;

  return data;
}

export async function signOut(everywhere: boolean): Promise<void> {
  const { error } = everywhere
    ? await api.POST("/auth/logout-all")
    : await api.POST("/auth/logout");

  if (error) throw error;
}

export async function fetchMe(): Promise<User> {
  const { data, error } = await api.GET("/auth/me");

  if (error) throw error;

  return data;
}

export async function fetchOrders(): Promise<Order[]> {
  const { data, error } = await api.GET("/orders");

  if (error) throw error;

  return data;
}

export async function fetchOwnEvents(): Promise<Event[]> {
  const { data, error } = await api.GET("/organizer/events");

  if (error) throw error;

  return data;
}

export async function fetchOwnEvent(eventId: string): Promise<Event> {
  const { data, error } = await api.GET("/organizer/events/{eventId}", {
    params: { path: { eventId } },
  });

  if (error) throw error;

  return data;
}

export async function updateOwnEvent(eventId: string, body: UpdateEventRequest): Promise<Event> {
  const { data, error } = await api.PATCH("/organizer/events/{eventId}", {
    params: { path: { eventId } },
    body,
  });

  if (error) throw error;

  return data;
}

export async function fetchProviders(): Promise<LinkedProviders> {
  const { data, error } = await api.GET("/auth/providers");

  if (error) throw error;

  return data;
}

export async function startGoogleLink(): Promise<string> {
  const { data, error } = await api.POST("/auth/google/link");

  if (error) throw error;

  return data.url;
}

export async function fetchSeatMap(eventId: string): Promise<SeatMap> {
  const { data, error } = await api.GET("/events/{eventId}/seats", {
    params: { path: { eventId } },
  });

  if (error) throw error;

  return data;
}

export async function fetchOrder(orderId: string): Promise<Order> {
  const { data, error } = await api.GET("/orders/{orderId}", { params: { path: { orderId } } });

  if (error) throw error;

  return data;
}

export interface CreateOrderInput {
  eventId: string;
  seatIds: string[];
  idempotencyKey: string;
}

// УВАГА: ключ приходить ЗЗОВНІ. Якщо генерувати його тут, кожен повтор отримає новий
export async function createOrder({ idempotencyKey, ...body }: CreateOrderInput): Promise<Order> {
  const { data, error } = await api.POST("/orders", {
    params: { header: { "Idempotency-Key": idempotencyKey } },
    body,
  });

  if (error) throw error;

  return data;
}

export async function cancelOrder(orderId: string): Promise<Order> {
  const { data, error } = await api.POST("/orders/{orderId}/cancel", {
    params: { path: { orderId } },
  });

  if (error) throw error;

  return data;
}
