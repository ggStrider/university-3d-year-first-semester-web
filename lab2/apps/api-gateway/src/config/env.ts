import { z } from "zod";

/**
 * Конфігурація з оточення — читається й перевіряється ОДИН раз при старті.
 *
 * Якщо PORT=abc, хочемо впасти одразу з зрозумілою помилкою, а не отримати
 * NaN десь у listen() за годину налагодження.
 */
const envSchema = z.object({
  // nest start --watch не виставляє NODE_ENV, тож за замовчуванням — розробка.
  // У продакшні (тиждень 12+) значення прийде з оточення контейнера.
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
  PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  WEB_ORIGIN: z.string().url().default("http://localhost:5173"),
  LOG_LEVEL: z.enum(["trace", "debug", "info", "warn", "error", "fatal"]).default("info"),
});

export const env = envSchema.parse(process.env);
