import { buy, CONCURRENCY, countByStatus, freeSeats, login, prisma, report } from "./common";

const EVENT_ID = "018f2c1e-4a7b-7c3d-9e1f-2a5b6c7d8e9f";

// УВАГА: Idempotency-Key тут НЕ надсилаємо. З одним ключем усі 50 злились би в одне
// замовлення, і тест проходив би навіть на зламаному резерві
async function main(): Promise<void> {
  const token = await login();
  const seatId = (await freeSeats(EVENT_ID, 1))[0]!;
  const before = await prisma.event.findUniqueOrThrow({ where: { id: EVENT_ID } });

  console.log(`Подія: ${EVENT_ID}\nМісце: ${seatId}\nПотоків: ${CONCURRENCY}`);

  const started = Date.now();
  // спершу масив обіцянок, і лише потім чекаємо. for з await гонки не створить
  const statuses = await Promise.all(
    Array.from({ length: CONCURRENCY }, () => buy(token, EVENT_ID, [seatId])),
  );
  const ms = Date.now() - started;

  const counts = countByStatus(statuses);
  console.log("Розподіл кодів відповіді:");
  for (const [status, count] of [...counts].sort()) console.log(`  ${status}: ${count}`);
  console.log(`Час: ${ms} мс`);

  // коди відповіді можуть брехати, правду каже лише стан бази
  const seat = await prisma.seat.findUniqueOrThrow({ where: { id: seatId } });
  const items = await prisma.orderItem.count({ where: { seatId, releasedAt: null } });
  const after = await prisma.event.findUniqueOrThrow({ where: { id: EVENT_ID } });
  console.log(
    `База: місце ${seat.status}, позицій на місце ${items}, вільних місць ${after.availableSeats}`,
  );

  report([
    ["рівно одне 201 Created", counts.get(201) === 1],
    ["решта - 409 Conflict", counts.get(409) === CONCURRENCY - 1],
    ["жодної помилки 5xx", statuses.every((s) => s > 0 && s < 500)],
    ["місце у стані HELD", seat.status === "HELD"],
    ["місце в одному замовленні", items === 1],
    [
      "лічильник вільних місць зменшився рівно на 1",
      before.availableSeats - after.availableSeats === 1,
    ],
  ]);
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
