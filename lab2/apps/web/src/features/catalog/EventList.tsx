import { useEventCatalog } from "./useEventCatalog";
import { formatMoney, formatStartsAt } from "./formatters";

export function EventList() {
  const catalog = useEventCatalog();

  if (catalog.kind === "loading") {
    return (
      <p className="status" role="status">
        Завантаження подій…
      </p>
    );
  }

  if (catalog.kind === "error") return <p role="alert">{catalog.message}</p>;

  if (catalog.kind === "empty") {
    return (
      <p className="status" role="status">
        Подій поки немає. Зазирніть пізніше.
      </p>
    );
  }

  return (
    <ul className="event-list">
      {catalog.events.map((e) => (
        <li key={e.id}>
          <strong>{e.title}</strong> — {e.venue.city}, {formatStartsAt(e.startsAt)}
          {" · від "}
          {formatMoney(e.minPrice)}
        </li>
      ))}
    </ul>
  );
}
