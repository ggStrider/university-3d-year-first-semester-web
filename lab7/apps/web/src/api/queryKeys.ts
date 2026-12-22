import type { CatalogFilters } from "./queries";

export const eventKeys = {
  all: ["events"] as const,
  list: (filters: CatalogFilters) => ["events", "list", filters] as const,
  detail: (eventId: string) => ["events", "detail", eventId] as const,
  seats: (eventId: string) => ["events", "seats", eventId] as const,
};

export const favoriteKeys = {
  all: ["favorites"] as const,
};

export const authKeys = {
  all: ["auth"] as const,
  me: ["auth", "me"] as const,
};

export const organizerKeys = {
  all: ["organizer"] as const,
  list: ["organizer", "list"] as const,
  detail: (eventId: string) => ["organizer", "detail", eventId] as const,
};

export const orderKeys = {
  all: ["orders"] as const,
  detail: (orderId: string) => ["orders", "detail", orderId] as const,
};
