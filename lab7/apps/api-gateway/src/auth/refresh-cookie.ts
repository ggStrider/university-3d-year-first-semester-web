import type { Response } from "express";
import { env } from "../config/env";

export const REFRESH_COOKIE = "refreshToken";

const DAY_MS = 86_400_000;

const options = {
  // JavaScript на сторінці не бачить токен, навіть наш власний. XSS його не винесе
  httpOnly: true,
  // локально HTTPS немає, тому лише в продакшні
  secure: env.NODE_ENV === "production",
  // браузер не додасть cookie до запиту, який почав інший сайт (основний захист від CSRF)
  sameSite: "strict",
  // cookie йде лише на /auth/*, в інші запити не потрапляє
  path: "/auth",
} as const;

export function setRefreshCookie(res: Response, token: string): void {
  res.cookie(REFRESH_COOKIE, token, { ...options, maxAge: env.REFRESH_TTL_DAYS * DAY_MS });
}

// path і решта прапорців мають збігатися, інакше браузер не знайде, що стирати
export function clearRefreshCookie(res: Response): void {
  res.clearCookie(REFRESH_COOKIE, options);
}
