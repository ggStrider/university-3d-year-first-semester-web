import createClient from "openapi-fetch";
import type { AuthResponse, paths } from "@eventhub/contracts";
import { getAccessToken, setAccessToken } from "./token";

/**
 * Типізований клієнт API.
 *
 * createClient<paths> - тут і відбувається вся магія: з типу paths,
 * згенерованого зі специфікації, openapi-fetch виводить
 * дозволені шляхи, параметри запиту й типи відповідей.
 *
 * Адреса береться з VITE_API_URL (див. .env.example). Тепер це /api:
 * запити йдуть на той самий сайт, а Vite проксує їх на бекенд.
 * Без цього SameSite=Strict не пустить refresh-cookie (різні сайти).
 */
const BASE_URL = import.meta.env.VITE_API_URL;

// Маршрути, де 401 означає "невірний пароль" або "сесії немає", а не "токен протермінувався".
// Їх не повторюємо, інакше зациклимось. /auth/me сюди НЕ входить: він якраз має оновлюватись
const NO_RETRY = ["/auth/login", "/auth/register", "/auth/refresh", "/auth/logout"];

let refreshInFlight: Promise<boolean> | null = null;

/**
 * Одне оновлення на всіх. Якщо одночасно летіло п'ять запитів і всі отримали 401,
 * оновлення має статися один раз. Інакше перший запит обміняє refresh-токен,
 * решта прийдуть зі старим, і наш власний сервер, побачивши повтор,
 * відкличе ланцюжок. Користувача викине через нашу ж помилку.
 */
export function refreshAccessToken(): Promise<boolean> {
  refreshInFlight ??= (async () => {
    try {
      return await withRefreshLock(requestNewToken);
    } finally {
      refreshInFlight = null;
    }
  })();

  return refreshInFlight;
}

async function requestNewToken(): Promise<boolean> {
  const res = await fetch(`${BASE_URL}/auth/refresh`, { method: "POST", credentials: "include" });

  // Токен забули лише на 401. Якщо бекенд просто не відповів, сесія може бути живою
  if (res.status === 401) setAccessToken(null);
  if (!res.ok) return false;

  setAccessToken(((await res.json()) as AuthResponse).accessToken);

  return true;
}

// Cookie спільна для всіх вкладок. Якщо дві оновлюються одночасно, друга відправить
// уже стару cookie, і сервер вирішить, що токен вкрадено. Замок ставить їх у чергу:
// друга вкладка, діставши його, віддасть вже нову cookie (див. ADR-005)
async function withRefreshLock<T>(task: () => Promise<T>): Promise<T> {
  if (!("locks" in navigator)) return task();

  return await navigator.locks.request("eventhub-refresh", task);
}

function withToken(request: Request): Request {
  const token = getAccessToken();
  if (!token) return request;

  const headers = new Headers(request.headers);
  headers.set("Authorization", `Bearer ${token}`);

  return new Request(request, { headers });
}

async function authFetch(input: Request): Promise<Response> {
  // тіло запиту можна прочитати лише раз, тому для повтору лишаємо копію
  const retry = input.clone();

  const sentToken = getAccessToken();
  const response = await fetch(withToken(input));

  const { pathname } = new URL(input.url);
  const skip = NO_RETRY.some((route) => pathname.endsWith(route));
  if (response.status !== 401 || skip) return response;

  // Токен уже змінили, поки наш запит летів: хтось інший встиг оновити сесію.
  // Другого оновлення не потрібно, досить повторити з новим токеном
  const current = getAccessToken();
  if (current && current !== sentToken) return fetch(withToken(retry));

  const refreshed = await refreshAccessToken();
  if (!refreshed) return response;

  return fetch(withToken(retry));
}

export const api = createClient<paths>({
  baseUrl: BASE_URL,
  fetch: authFetch,
  credentials: "include",
});
