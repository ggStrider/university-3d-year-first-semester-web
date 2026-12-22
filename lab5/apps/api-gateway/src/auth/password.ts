import * as argon2 from "argon2";

// Окремий файл, бо його імпортує ще й prisma/seed.ts, а там Nest немає
const OPTIONS = {
  type: argon2.argon2id,
  memoryCost: 65536, // 64 МБ на одну перевірку
  timeCost: 3,
} as const;

export function hashPassword(plain: string): Promise<string> {
  return argon2.hash(plain, OPTIONS);
}

// Сіль і параметри лежать у самому хеші, тому порівнювати через === не можна
export function verifyPassword(hash: string, plain: string): Promise<boolean> {
  return argon2.verify(hash, plain);
}
