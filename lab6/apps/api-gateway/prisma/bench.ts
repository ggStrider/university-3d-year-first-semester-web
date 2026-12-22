import { PrismaClient } from "@prisma/client";
import { config as loadDotenv } from "dotenv";

loadDotenv();

const prisma = new PrismaClient();

// усі тестові події висять на одному майданчику - так їх легко прибрати
const BENCH_VENUE = {
  id: "018f2c1e-0000-7c3d-9e1f-2a5b6c7dbe00",
  name: "Bench",
  city: "Bench",
};

const TOTAL = 100_000;
const BATCH = 5_000;
const START = Date.parse("2027-01-01T00:00:00Z");

async function clean(): Promise<void> {
  const { count } = await prisma.event.deleteMany({ where: { venueId: BENCH_VENUE.id } });
  await prisma.venue.deleteMany({ where: { id: BENCH_VENUE.id } });

  console.log(`Видалено ${count} тестових подій`);
}

async function fill(): Promise<void> {
  const startedAt = Date.now();

  await clean();
  await prisma.venue.create({ data: BENCH_VENUE });

  // подія без власника неможлива, тож для заміру є службовий організатор (увійти ним не можна)
  const organizer = await prisma.user.upsert({
    where: { email: "bench@eventhub.invalid" },
    update: {},
    create: { email: "bench@eventhub.invalid", role: "ORGANIZER" },
  });

  for (let offset = 0; offset < TOTAL; offset += BATCH) {
    await prisma.event.createMany({
      data: Array.from({ length: BATCH }, (_, i) => ({
        title: `Bench ${offset + i}`,
        category: "concert" as const,
        startsAt: new Date(START + (offset + i) * 60_000),
        minPriceCents: 10_000,
        venueId: BENCH_VENUE.id,
        organizerId: organizer.id,
      })),
    });
  }

  // без свіжої статистики планувальник може обрати не той план
  await prisma.$executeRaw`ANALYZE "Event"`;

  console.log(`Створено ${TOTAL} з ${TOTAL}`);
  console.log(`Готово за ${((Date.now() - startedAt) / 1000).toFixed(1)} с`);
}

(process.argv.includes("--clean") ? clean() : fill())
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
