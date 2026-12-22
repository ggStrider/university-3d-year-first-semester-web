-- Звіт організатора: продані місця й виручка по кожній події.
-- Рахуються тільки оплачені замовлення, ціна - з OrderItem (на момент покупки).
SELECT
  e."id",
  e."title",
  COUNT(oi."seatId") FILTER (WHERE o."status" = 'PAID')                      AS "soldSeats",
  COALESCE(SUM(oi."priceCents") FILTER (WHERE o."status" = 'PAID'), 0)       AS "revenueCents"
FROM "Event" e
LEFT JOIN "Seat" s       ON s."eventId" = e."id"
LEFT JOIN "OrderItem" oi ON oi."seatId" = s."id"
LEFT JOIN "Order" o      ON o."id" = oi."orderId"
GROUP BY e."id"
ORDER BY "revenueCents" DESC, e."id";
