import { useInfiniteQuery } from "@tanstack/react-query";
import { fetchEvents } from "../../api/queries";
import { eventKeys } from "../../api/queryKeys";
import { EmptyState, ErrorState, EventListSkeleton } from "../../components/States";
import { EventCard } from "./EventCard";
import { Filters } from "./Filters";
import { useCatalogFilters } from "./useCatalogFilters";

export function CatalogPage() {
  const { filters, setFilter, reset, isEmpty } = useCatalogFilters();

  return (
    <>
      <Filters filters={filters} setFilter={setFilter} />
      <EventList filters={filters} onReset={isEmpty ? undefined : reset} />
    </>
  );
}

interface ListProps {
  filters: ReturnType<typeof useCatalogFilters>["filters"];
  onReset?: (() => void) | undefined;
}

function EventList({ filters, onReset }: ListProps) {
  const query = useInfiniteQuery({
    queryKey: eventKeys.list(filters),
    queryFn: ({ pageParam }) => fetchEvents(filters, pageParam),
    initialPageParam: undefined as string | undefined,
    // null з контракту треба перетворити на undefined, інакше кнопка не зникне
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
  });

  if (query.isPending) return <EventListSkeleton />;

  // якщо дані вже є, невдале оновлення їх не ховає
  if (query.isError && !query.data) {
    return <ErrorState error={query.error} onRetry={() => void query.refetch()} />;
  }

  const events = query.data.pages.flatMap((page) => page.items);

  if (events.length === 0) return <EmptyState onReset={onReset} />;

  return (
    <>
      <ul className="event-list">
        {events.map((event) => (
          <EventCard key={event.id} event={event} />
        ))}
      </ul>

      {query.isFetchNextPageError && (
        <p className="state--error" role="alert">
          Не вдалося завантажити наступну сторінку.
        </p>
      )}

      {query.hasNextPage && (
        <button
          type="button"
          className="more"
          disabled={query.isFetchingNextPage}
          onClick={() => void query.fetchNextPage()}
        >
          {query.isFetchingNextPage ? "Завантаження…" : "Показати ще"}
        </button>
      )}
    </>
  );
}
