import type { OrderStatus } from "@eventhub/contracts";

export const STATUS_TEXT: Record<OrderStatus, string> = {
  PENDING: "Очікує оплати",
  PAID: "Оплачено",
  CANCELLED: "Скасовано",
  EXPIRED: "Час резерву минув",
  REFUNDED: "Повернено кошти",
};
