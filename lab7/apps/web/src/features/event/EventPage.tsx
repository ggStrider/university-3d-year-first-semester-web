import { useQuery } from "@tanstack/react-query";
import { Link, useLocation, useParams } from "react-router-dom";
import { fetchEvent } from "../../api/queries";
import { eventKeys } from "../../api/queryKeys";
import { ErrorState, EventListSkeleton } from "../../components/States";
import { formatMoney, formatStartsAt } from "../catalog/formatters";
import { FavoriteButton } from "../favorites/FavoriteButton";
import { SeatPicker } from "./SeatPicker";

export function EventPage() {
  const { eventId } = useParams<{ eventId: string }>();
  const location = useLocation();
  const search = (location.state as { search?: string } | null)?.search ?? "";

  const { data, isPending, isError, error, refetch } = useQuery({
    queryKey: eventKeys.detail(eventId ?? ""),
    queryFn: () => fetchEvent(eventId!),
    enabled: Boolean(eventId),
  });

  const back = (
    <Link className="back" to={{ pathname: "/", search }}>
      ← До каталогу
    </Link>
  );

  if (isPending) {
    return (
      <>
        {back}
        <EventListSkeleton />
      </>
    );
  }

  if (isError && !data) {
    return (
      <>
        {back}
        <ErrorState error={error} onRetry={() => void refetch()} />
      </>
    );
  }

  return (
    <>
      {back}
      <article className="card event">
        <div>
          <h2>{data.title}</h2>
          {data.description && <p>{data.description}</p>}
          <p>{formatStartsAt(data.startsAt)}</p>
          <p>
            {data.venue.name}, {data.venue.city}
          </p>
          <p>
            Від {formatMoney(data.minPrice)} · вільних місць: {data.availableSeats}
          </p>
        </div>
        <FavoriteButton eventId={data.id} title={data.title} />
      </article>

      {/* key: на іншій події вибір місць починається з нуля */}
      <SeatPicker key={data.id} eventId={data.id} />
    </>
  );
}
