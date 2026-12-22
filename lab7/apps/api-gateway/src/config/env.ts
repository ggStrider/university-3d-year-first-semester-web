import { config as loadDotenv } from "dotenv";
import { z } from "zod";

// Саме тут, а не в main.ts: env парситься під час імпорту
loadDotenv();

/**
 * Конфігурація з оточення — читається й перевіряється ОДИН раз при старті.
 *
 * Якщо PORT=abc, хочемо впасти одразу з зрозумілою помилкою, а не отримати
 * NaN десь у listen() за годину налагодження.
 */
const envSchema = z.object({
  DATABASE_URL: z.string().url(), // без дефолту: краще впасти, ніж підключитись "кудись"
  // 1 - запис в обране віддає 500, щоб перевірити відкат на фронтенді
  FAVORITES_FAIL: z.enum(["0", "1"]).default("0"),
  PRISMA_LOG: z.enum(["query", "off"]).default("off"),

  // nest start --watch не виставляє NODE_ENV, тож за замовчуванням — розробка.
  // У продакшні (тиждень 12+) значення прийде з оточення контейнера.
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
  PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  WEB_ORIGIN: z.string().url().default("http://localhost:5173"),
  LOG_LEVEL: z.enum(["trace", "debug", "info", "warn", "error", "fatal"]).default("info"),

  // Хто знає секрет, той підпише токен від імені будь-кого. Дефолту немає навмисно
  JWT_ACCESS_SECRET: z.string().min(32, "щонайменше 32 символи"),
  JWT_ACCESS_TTL_SECONDS: z.coerce.number().int().min(60).default(900),
  REFRESH_TTL_DAYS: z.coerce.number().int().min(1).max(90).default(30),

  // скільки хвилин замовлення тримає місця
  ORDER_HOLD_MINUTES: z.coerce.number().int().min(1).max(1440).default(15),
  // фоновий прибиральник протермінованих резервів
  SWEEPER_ENABLED: z
    .enum(["true", "false"])
    .default("true")
    // z.coerce.boolean() тут НЕ ГОДИТЬСЯ: рядок "false" він перетворює на true
    .transform((value) => value === "true"),
  // скільки замовлень прибирати за прохід
  SWEEPER_BATCH: z.coerce.number().int().min(1).max(1000).default(200),

  // Порожні значення дозволені: без них стартує все, крім входу через Google
  GOOGLE_CLIENT_ID: z.string().default(""),
  GOOGLE_CLIENT_SECRET: z.string().default(""),
  GOOGLE_REDIRECT_URI: z.string().url().default("http://localhost:5173/api/auth/google/callback"),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  const lines = parsed.error.issues.map((i) => `  ${i.path.join(".")}: ${i.message}`);
  throw new Error(`Некоректне оточення:\n${lines.join("\n")}`);
}

export const env = parsed.data;

// Значення з .env.example стартує, але в продакшні це пряма діра
if (env.NODE_ENV === "production" && env.JWT_ACCESS_SECRET.startsWith("change-me")) {
  throw new Error("Некоректне оточення:\n  JWT_ACCESS_SECRET: замініть значення з прикладу");
}
