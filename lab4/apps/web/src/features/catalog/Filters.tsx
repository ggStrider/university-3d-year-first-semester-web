import type { CatalogFilters } from "../../api/queries";
import { SearchInput } from "./SearchInput";

const CITIES = ["Вінниця", "Дніпро", "Київ", "Львів", "Одеса", "Харків"];

interface Props {
  filters: CatalogFilters;
  setFilter: (key: keyof CatalogFilters, value: string, replace?: boolean) => void;
}

export function Filters({ filters, setFilter }: Props) {
  return (
    <section className="filters" aria-label="Фільтри">
      <div className="chips">
        {CITIES.map((city) => (
          <button
            key={city}
            type="button"
            aria-pressed={filters.city === city}
            // повторний клік знімає фільтр
            onClick={() => setFilter("city", filters.city === city ? "" : city)}
          >
            {city}
          </button>
        ))}
      </div>

      <div className="filters__fields">
        <SearchInput
          value={filters.q ?? ""}
          // у межах набору не засмічуємо історію
          onSearch={(q) => setFilter("q", q, Boolean(filters.q) && Boolean(q))}
        />

        <label>
          Починаючи з
          <input
            type="date"
            value={filters.from ?? ""}
            onChange={(e) => setFilter("from", e.target.value)}
          />
        </label>
      </div>
    </section>
  );
}
