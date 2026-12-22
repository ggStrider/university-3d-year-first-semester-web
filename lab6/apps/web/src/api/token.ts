// Access-токен живе лише в змінній модуля. Не в сховищі браузера: звідти його дістане
// будь-який скрипт на сторінці. Ціна: після F5 токена немає, і застосунок мовчки
// отримує новий через refresh-cookie (див. AuthProvider).
let accessToken: string | null = null;

const listeners = new Set<() => void>();

export function getAccessToken(): string | null {
  return accessToken;
}

export function setAccessToken(token: string | null): void {
  if (token === accessToken) return;

  accessToken = token;
  listeners.forEach((listener) => listener());
}

// Для useSyncExternalStore: компоненти бачать вхід і вихід, навіть якщо
// сесія закінчилась посеред запиту, а не після кліку на "Вийти"
export function subscribeToken(listener: () => void): () => void {
  listeners.add(listener);

  return () => {
    listeners.delete(listener);
  };
}
