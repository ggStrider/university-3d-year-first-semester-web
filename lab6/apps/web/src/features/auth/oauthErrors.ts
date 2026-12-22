// Ключі - тип помилки з ?oauthError (без /errors/)
const MESSAGES: Record<string, string> = {
  "oauth-not-configured": "Вхід через Google не налаштовано",
  "oauth-state-mismatch": "Сеанс входу недійсний, спробуйте ще раз",
  "oauth-cancelled": "Вхід через Google скасовано",
  "oauth-exchange-failed": "Google не підтвердив вхід",
  "oauth-email-not-verified": "Пошта в Google не підтверджена",
  "account-exists": "Ця пошта вже зареєстрована з паролем. Увійдіть паролем і прив'яжіть Google у кабінеті",
  "oauth-already-linked": "Цей Google-акаунт або ваш акаунт уже прив'язаний",
};

// Текст з адреси не показуємо: посилання міг скласти хто завгодно
export function oauthErrorText(code: string | null): string | null {
  if (!code) return null;

  return Object.hasOwn(MESSAGES, code) ? MESSAGES[code]! : "Не вдалося увійти через Google";
}
