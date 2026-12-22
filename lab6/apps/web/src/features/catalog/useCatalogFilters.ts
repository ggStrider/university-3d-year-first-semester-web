import { useCallback, useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import type { CatalogFilters } from "../../api/queries";

// Єдине джерело правди для фільтрів - URL
export function useCatalogFilters() {
  const [params, setParams] = useSearchParams();

  const filters: CatalogFilters = useMemo(
    () => ({
      city: params.get("city") ?? undefined,
      from: params.get("from") ?? undefined,
      q: params.get("q") ?? undefined,
    }),
    [params],
  );

  const setFilter = useCallback(
    (key: keyof CatalogFilters, value: string, replace = false) => {
      setParams(
        (prev) => {
          const next = new URLSearchParams(prev);

          if (value) next.set(key, value);
          else next.delete(key);

          return next;
        },
        { replace },
      );
    },
    [setParams],
  );

  const reset = useCallback(() => setParams({}), [setParams]);
  const isEmpty = !filters.city && !filters.from && !filters.q;

  return { filters, setFilter, reset, isEmpty };
}
