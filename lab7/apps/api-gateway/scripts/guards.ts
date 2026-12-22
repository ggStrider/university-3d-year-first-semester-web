import { randomUUID } from "node:crypto";
import { buy, CONCURRENCY, countByStatus, freeSeats, login, prisma, report } from "./common";

// Джазовий квартет: у student@ тут ще немає квитків
const EVENT_ID = "018f2c1e-4a7b-7c3d-9e1f-2a5b6c7d8ea0";

/** Один ключ на 50 паралельних запитів: замовлення одне, решта - повтори */
async function sameKey(token: string): Promise<void> {
  const [seatId] = await freeSeats(EVENT_ID, 1);
  const key = randomUUID();

  const statuses = await Promise.all(
    Array.from({ length: CONCURRENCY }, () => buy(token, EVENT_ID, [seatId!], key)),
  );
  const counts = countByStatus(statuses);
  console.log("Один ключ, 50 потоків:", Object.fromEntries(counts));

  report([
    ["одне 201", counts.get(201) === 1],
    ["решта - 200", counts.get(200) === CONCURRENCY - 1],
    [
      "у базі одне замовлення",
      (await prisma.order.count({ where: { idempotencyKey: key } })) === 1,
    ],
  ]);

  const [otherSeat] = await freeSeats(EVENT_ID, 1);
  report([
    ["той самий ключ з іншим тілом - 422", (await buy(token, EVENT_ID, [otherSeat!], key)) === 422],
  ]);
}

/** Десять паралельних замовлень по одному місцю: пройти мають лише ті, що влазять у ліміт */
async function ticketLimit(token: string): Promise<void> {
  const seatIds = await freeSeats(EVENT_ID, 10);

  const statuses = await Promise.all(seatIds.map((id) => buy(token, EVENT_ID, [id])));
  const counts = countByStatus(statuses);
  console.log("Ліміт квитків, 10 паралельних замовлень:", Object.fromEntries(counts));

  const owned = await prisma.orderItem.count({
    where: {
      releasedAt: null,
      order: { eventId: EVENT_ID, user: { email: "student@example.com" } },
    },
  });
  report([
    ["жодної помилки 5xx", statuses.every((s) => s > 0 && s < 500)],
    ["на руках рівно 4 квитки", owned === 4],
  ]);
}

async function main(): Promise<void> {
  const token = await login();
  await sameKey(token);
  await ticketLimit(token);
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
