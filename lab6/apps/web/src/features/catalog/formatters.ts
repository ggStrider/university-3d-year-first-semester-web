import type { Money } from "@eventhub/contracts";

const DATE_TIME = new Intl.DateTimeFormat("uk-UA", {
  dateStyle: "long",
  timeStyle: "short",
});

export function formatStartsAt(isoDate: string): string {
  return DATE_TIME.format(new Date(isoDate));
}

/**
 * amount приходить у копійках — ділимо на 100 ЛИШЕ для показу.
 * У розрахунках копійки НІКОЛИ не перетворюються на дробові гривні,
 * бо 0.1 + 0.2 !== 0.3 і звіт за місяць це покаже.
 *
 * Валюту беремо з самої суми, а не хардкодимо "грн":
 * число без валюти — це просто число.
 */
export function formatMoney(money: Money): string {
  return new Intl.NumberFormat("uk-UA", {
    style: "currency",
    currency: money.currency,
  }).format(money.amount / 100);
}
