-- Резерв місць: TTL, автомат станів, ідемпотентність.
-- У таблицях вже можуть бути замовлення, тому нові колонки спершу необов'язкові,
-- потім заповнюються, і лише тоді стають NOT NULL

ALTER TYPE "OrderStatus" ADD VALUE 'EXPIRED';
ALTER TYPE "OrderStatus" ADD VALUE 'REFUNDED';

ALTER TABLE "Seat" ADD COLUMN "holdExpiresAt" TIMESTAMPTZ(3);
CREATE INDEX "Seat_status_holdExpiresAt_idx" ON "Seat"("status", "holdExpiresAt");

ALTER TABLE "Order"
  ADD COLUMN "eventId" UUID,
  ADD COLUMN "totalCents" INTEGER,
  ADD COLUMN "currency" CHAR(3) NOT NULL DEFAULT 'UAH',
  ADD COLUMN "holdExpiresAt" TIMESTAMPTZ(3),
  ADD COLUMN "idempotencyKey" TEXT,
  ADD COLUMN "updatedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  ALTER COLUMN "customerEmail" DROP NOT NULL;

UPDATE "Order" o SET
  "eventId" = (
    SELECT s."eventId" FROM "OrderItem" i JOIN "Seat" s ON s."id" = i."seatId"
    WHERE i."orderId" = o."id" LIMIT 1
  ),
  "totalCents" = (SELECT COALESCE(SUM(i."priceCents"), 0) FROM "OrderItem" i WHERE i."orderId" = o."id"),
  "holdExpiresAt" = o."createdAt" + INTERVAL '15 minutes';

-- замовлення без жодної позиції не належить жодній події, показати в ньому нічого
DELETE FROM "Order" WHERE "eventId" IS NULL;

ALTER TABLE "Order"
  ALTER COLUMN "eventId" SET NOT NULL,
  ALTER COLUMN "totalCents" SET NOT NULL,
  ALTER COLUMN "holdExpiresAt" SET NOT NULL;

ALTER TABLE "Order" ADD CONSTRAINT "Order_eventId_fkey"
  FOREIGN KEY ("eventId") REFERENCES "Event"("id") ON DELETE CASCADE ON UPDATE CASCADE;

DROP INDEX "Order_userId_idx";
CREATE INDEX "Order_userId_createdAt_idx" ON "Order"("userId", "createdAt");
CREATE INDEX "Order_status_holdExpiresAt_idx" ON "Order"("status", "holdExpiresAt");
CREATE UNIQUE INDEX "Order_idempotencyKey_key" ON "Order"("idempotencyKey");

ALTER TABLE "OrderItem" ADD COLUMN "id" UUID, ADD COLUMN "releasedAt" TIMESTAMPTZ(3);
UPDATE "OrderItem" SET "id" = gen_random_uuid();
UPDATE "OrderItem" i SET "releasedAt" = CURRENT_TIMESTAMP
  FROM "Order" o WHERE o."id" = i."orderId" AND o."status" = 'CANCELLED';
ALTER TABLE "OrderItem" DROP CONSTRAINT "OrderItem_pkey";
ALTER TABLE "OrderItem" ALTER COLUMN "id" SET NOT NULL;
ALTER TABLE "OrderItem" ADD CONSTRAINT "OrderItem_pkey" PRIMARY KEY ("id");
CREATE INDEX "OrderItem_orderId_idx" ON "OrderItem"("orderId");

-- Остання лінія оборони: одне місце лише в одному ЖИВОМУ замовленні
CREATE UNIQUE INDEX "OrderItem_seatId_key" ON "OrderItem"("seatId") WHERE "releasedAt" IS NULL;
