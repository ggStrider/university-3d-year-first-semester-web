import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { fetchOwnEvents } from "../../api/queries";
import { organizerKeys } from "../../api/queryKeys";
import { ErrorState, EventListSkeleton } from "../../components/States";
import { formatStartsAt } from "../catalog/formatters";

export function OrganizerPage() {
  const { data, isPending, isError, error, refetch } = useQuery({
    queryKey: organizerKeys.list,
    queryFn: fetchOwnEvents,
  });

  if (isPending) return <EventListSkeleton />;
  if (isError && !data) return <ErrorState error={error} onRetry={() => void refetch()} />;

  return (
    <>
      <h2 className="section-title">Кабінет організатора</h2>

      {data.length === 0 && <p className="status">У вас поки немає подій.</p>}

      <ul className="event-list">
        {data.map((event) => (
          <li key={event.id} className="card">
            <div>
              <Link to={`/organizer/events/${event.id}`}>{event.title}</Link>
              <p>
                {formatStartsAt(event.startsAt)} · {event.venue.name}, {event.venue.city}
              </p>
            </div>
            <span>місць: {event.availableSeats}</span>
          </li>
        ))}
      </ul>
    </>
  );
}
