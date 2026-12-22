import { PrismaClient } from "@prisma/client";
import { config as loadDotenv } from "dotenv";

loadDotenv();

export const prisma = new PrismaClient();
export const API = process.env["API_URL"] ?? "http://127.0.0.1:3000";
export const CONCURRENCY = 50;

export async function login(email = "student@example.com"): Promise<string> {
  const res = await fetch(`${API}/auth/login`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ email, password: "eventhub-demo-2026" }),
  });
  if (!res.ok)
    throw new Error(`Вхід не вдався: ${res.status}. Чи запущений бекенд і чи виконано db:reset?`);

  return ((await res.json()) as { accessToken: string }).accessToken;
}

export async function freeSeats(eventId: string, count: number): Promise<string[]> {
  const seats = await prisma.seat.findMany({
    where: { eventId, status: "FREE" },
    orderBy: [{ rowLabel: "asc" }, { number: "asc" }],
    take: count,
  });
  if (seats.length < count) throw new Error("Бракує вільних місць: виконайте db:reset");

  return seats.map((s) => s.id);
}

/** Повертає код відповіді. 0 - мережева помилка: теж результат, і дуже поганий */
export function buy(
  token: string,
  eventId: string,
  seatIds: string[],
  key?: string,
): Promise<number> {
  return fetch(`${API}/orders`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${token}`,
      ...(key ? { "idempotency-key": key } : {}),
    },
    body: JSON.stringify({ eventId, seatIds }),
  })
    .then((r) => r.status)
    .catch(() => 0);
}

export function countByStatus(statuses: number[]): Map<number, number> {
  const counts = new Map<number, number>();
  for (const status of statuses) counts.set(status, (counts.get(status) ?? 0) + 1);

  return counts;
}

export function report(checks: [string, boolean][]): void {
  for (const [name, ok] of checks) console.log(`${ok ? "✔" : "✘"} ${name}`);
  if (checks.some(([, ok]) => !ok)) process.exitCode = 1;
}
