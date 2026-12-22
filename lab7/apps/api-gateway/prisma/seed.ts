import { PrismaClient } from "@prisma/client";
import type { Prisma } from "@prisma/client";
import { config as loadDotenv } from "dotenv";
import { hashPassword } from "../src/auth/password";

loadDotenv();

const prisma = new PrismaClient();

// Id фіксовані: повторний запуск оновлює, а не дублює
const VENUES = [
  { id: "018f2c1e-0000-7c3d-9e1f-2a5b6c7d8e01", name: "Клуб «Підвал»", city: "Вінниця" },
  { id: "018f2c1e-0000-7c3d-9e1f-2a5b6c7d8e00", name: "Філармонія", city: "Вінниця" },
  { id: "018f2c1e-0000-7c3d-9e1f-2a5b6c7d8e02", name: "Палац мистецтв", city: "Львів" },
  { id: "018f2c1e-0000-7c3d-9e1f-2a5b6c7d8e03", name: "Одеська опера", city: "Одеса" },
  { id: "018f2c1e-0000-7c3d-9e1f-2a5b6c7d8e04", name: "Палац спорту", city: "Київ" },
  { id: "018f2c1e-0000-7c3d-9e1f-2a5b6c7d8e05", name: "Docklands", city: "Київ" },
  { id: "018f2c1e-0000-7c3d-9e1f-2a5b6c7d8e06", name: "Стрийський парк", city: "Львів" },
  { id: "018f2c1e-0000-7c3d-9e1f-2a5b6c7d8e07", name: "Театр ім. Шевченка", city: "Харків" },
  { id: "018f2c1e-0000-7c3d-9e1f-2a5b6c7d8e08", name: "Фестивальний причал", city: "Дніпро" },
];

// seats - місткість залу, 0 = без нумерованих місць
const EVENTS = [
  {
    id: "018f2c1e-4a7b-7c3d-9e1f-2a5b6c7d8ea0",
    title: "Джазовий квартет",
    category: "concert" as const,
    startsAt: "2026-10-19T20:00:00Z",
    venueId: "018f2c1e-0000-7c3d-9e1f-2a5b6c7d8e01",
    minPriceCents: 18000,
    availableSeats: 12,
    seats: 40,
  },
  {
    id: "018f2c1e-4a7b-7c3d-9e1f-2a5b6c7d8e9f",
    title: "Симфонічний вечір",
    description: "Програма з творів Лисенка та Дворжака",
    category: "concert" as const,
    startsAt: "2026-10-12T19:00:00Z",
    endsAt: "2026-10-12T21:30:00Z",
    venueId: "018f2c1e-0000-7c3d-9e1f-2a5b6c7d8e00",
    minPriceCents: 25000,
    availableSeats: 143,
    seats: 200,
  },
  {
    id: "018f2c1e-4a7b-7c3d-9e1f-2a5b6c7d8eb1",
    title: "Вечір вірменської музики",
    category: "concert" as const,
    startsAt: "2026-10-19T20:00:00Z",
    venueId: "018f2c1e-0000-7c3d-9e1f-2a5b6c7d8e02",
    minPriceCents: 22000,
    availableSeats: 80,
    seats: 120,
  },
  {
    id: "018f2c1e-4a7b-7c3d-9e1f-2a5b6c7d8ec2",
    title: "Лускунчик",
    category: "theatre" as const,
    startsAt: "2026-11-03T18:30:00Z",
    endsAt: "2026-11-03T21:00:00Z",
    venueId: "018f2c1e-0000-7c3d-9e1f-2a5b6c7d8e03",
    minPriceCents: 35000,
    availableSeats: 310,
    seats: 360,
  },
  {
    id: "018f2c1e-4a7b-7c3d-9e1f-2a5b6c7d8ed3",
    title: "Кубок міста з волейболу",
    category: "sport" as const,
    startsAt: "2026-11-14T15:00:00Z",
    venueId: "018f2c1e-0000-7c3d-9e1f-2a5b6c7d8e04",
    minPriceCents: 12000,
    availableSeats: 950,
    seats: 0,
  },
  {
    id: "018f2c1e-4a7b-7c3d-9e1f-2a5b6c7d8ee4",
    title: "Конференція Web Summit Ukraine",
    description: "Два дні доповідей про сучасну веброзробку",
    category: "conference" as const,
    startsAt: "2026-11-21T09:00:00Z",
    endsAt: "2026-11-22T17:00:00Z",
    venueId: "018f2c1e-0000-7c3d-9e1f-2a5b6c7d8e05",
    minPriceCents: 150000,
    availableSeats: 400,
    seats: 0,
  },
  {
    id: "018f2c1e-4a7b-7c3d-9e1f-2a5b6c7d8ef5",
    title: "Фестиваль вуличної їжі",
    category: "festival" as const,
    startsAt: "2026-12-05T11:00:00Z",
    venueId: "018f2c1e-0000-7c3d-9e1f-2a5b6c7d8e06",
    minPriceCents: 5000,
    availableSeats: 2000,
    seats: 0,
  },
  {
    id: "018f2c1e-4a7b-7c3d-9e1f-2a5b6c7d8ea8",
    title: "Новорічний джем",
    category: "concert" as const,
    startsAt: "2026-12-30T20:00:00Z",
    venueId: "018f2c1e-0000-7c3d-9e1f-2a5b6c7d8e01",
    minPriceCents: 20000,
    availableSeats: 0,
    seats: 41,
  },
  {
    id: "018f2c1e-4a7b-7c3d-9e1f-2a5b6c7d8f17",
    title: "Лісова пісня",
    category: "theatre" as const,
    startsAt: "2026-12-12T17:00:00Z",
    venueId: "018f2c1e-0000-7c3d-9e1f-2a5b6c7d8e07",
    minPriceCents: 30000,
    availableSeats: 25,
    seats: 40,
  },
  {
    id: "018f2c1e-4a7b-7c3d-9e1f-2a5b6c7d8f28",
    title: "Різдвяний ярмарок",
    category: "festival" as const,
    startsAt: "2026-12-19T10:00:00Z",
    venueId: "018f2c1e-0000-7c3d-9e1f-2a5b6c7d8e08",
    minPriceCents: 3000,
    availableSeats: 1500,
    seats: 0,
  },
];

// Демо-користувачі. Пароль відомий усім, тому в продакшні цей файл не запускається
const DEMO_PASSWORD = "eventhub-demo-2026";

// Порядок важливий: на нього посилаються ORGANIZERS і ORDERS нижче
const USERS = [
  {
    id: "018f2c1e-0000-7c3d-9e1f-2a5b6c7d9001",
    email: "student@example.com",
    role: "USER" as const,
  },
  {
    id: "018f2c1e-0000-7c3d-9e1f-2a5b6c7d9002",
    email: "organizer@example.com",
    role: "ORGANIZER" as const,
  },
  {
    id: "018f2c1e-0000-7c3d-9e1f-2a5b6c7d9003",
    email: "organizer2@example.com",
    role: "ORGANIZER" as const,
  },
  {
    id: "018f2c1e-0000-7c3d-9e1f-2a5b6c7d9004",
    email: "admin@example.com",
    role: "ADMIN" as const,
  },
];

// перші п'ять подій - першому організатору, решта - другому
const FIRST_ORGANIZER_EVENTS = 5;

// Замовлення на місця, які в сидах уже SOLD (перші місця Симфонічного вечора)
const SYMPHONY_ID = "018f2c1e-4a7b-7c3d-9e1f-2a5b6c7d8e9f";

const ORDERS = [
  {
    id: "018f2c1e-0000-7c3d-9e1f-2a5b6c7d9101",
    userId: USERS[0]!.id,
    customerEmail: USERS[0]!.email,
    numbers: [1, 2],
  },
  {
    id: "018f2c1e-0000-7c3d-9e1f-2a5b6c7d9102",
    userId: USERS[1]!.id,
    customerEmail: USERS[1]!.email,
    numbers: [3],
  },
];

const SEATS_PER_ROW = 20;

function buildSeats(event: (typeof EVENTS)[number]): Prisma.SeatCreateManyInput[] {
  // вільні місця в кінці залу, щоб їх кількість збігалась з availableSeats
  const soldCount = event.seats - event.availableSeats;

  return Array.from({ length: event.seats }, (_, i) => ({
    eventId: event.id,
    rowLabel: String(Math.floor(i / SEATS_PER_ROW) + 1),
    number: (i % SEATS_PER_ROW) + 1,
    priceCents: event.minPriceCents,
    status: i < soldCount ? ("SOLD" as const) : ("FREE" as const),
  }));
}

async function main(): Promise<void> {
  for (const venue of VENUES) {
    await prisma.venue.upsert({ where: { id: venue.id }, update: venue, create: venue });
  }

  const passwordHash = await hashPassword(DEMO_PASSWORD);

  for (const user of USERS) {
    await prisma.user.upsert({
      where: { email: user.email },
      update: { passwordHash, role: user.role },
      create: { ...user, passwordHash },
    });
  }

  for (const [index, { seats: _seats, ...event }] of EVENTS.entries()) {
    const organizer = index < FIRST_ORGANIZER_EVENTS ? USERS[1]! : USERS[2]!;
    const data = { ...event, organizerId: organizer.id };

    await prisma.event.upsert({ where: { id: event.id }, update: data, create: data });
  }

  const eventIds = EVENTS.map((e) => e.id);
  const seats = EVENTS.flatMap(buildSeats);

  // Місця перестворюються повністю. Позиції замовлень тримають місця (Restrict),
  // тому СПЕРШУ замовлення, потім місця
  const [removedOrders] = await prisma.$transaction([
    prisma.order.deleteMany({}),
    prisma.seat.deleteMany({ where: { eventId: { in: eventIds } } }),
    prisma.seat.createMany({ data: seats }),
  ]);

  for (const { numbers, ...order } of ORDERS) {
    const orderSeats = await prisma.seat.findMany({
      where: { eventId: SYMPHONY_ID, rowLabel: "1", number: { in: numbers } },
    });

    await prisma.order.create({
      data: {
        ...order,
        eventId: SYMPHONY_ID,
        totalCents: orderSeats.reduce((sum, seat) => sum + seat.priceCents, 0),
        holdExpiresAt: new Date(),
        status: "PAID",
        items: {
          create: orderSeats.map((seat) => ({ seatId: seat.id, priceCents: seat.priceCents })),
        },
      },
    });
  }

  console.log(
    `Створено ${VENUES.length} майданчиків, ${EVENTS.length} подій, ${seats.length} місць, ${USERS.length} користувачі; видалено замовлень: ${removedOrders.count}`,
  );
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
