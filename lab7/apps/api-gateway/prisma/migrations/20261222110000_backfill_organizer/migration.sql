-- Друга фаза expand-contract: лише дані. Події без власника дістаються адміністратору.
-- Якщо такі події є, а адміністратора немає, створюємо службового (без пароля, увійти ним не можна)
INSERT INTO "User" ("id", "email", "role")
SELECT '00000000-0000-7000-8000-000000000001', 'system@eventhub.invalid', 'ADMIN'
WHERE EXISTS (SELECT 1 FROM "Event" WHERE "organizerId" IS NULL)
  AND NOT EXISTS (SELECT 1 FROM "User" WHERE "role" = 'ADMIN');

UPDATE "Event"
SET "organizerId" = (SELECT "id" FROM "User" WHERE "role" = 'ADMIN' ORDER BY "createdAt", "id" LIMIT 1)
WHERE "organizerId" IS NULL;
