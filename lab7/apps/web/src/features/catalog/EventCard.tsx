import type { Event } from "@eventhub/contracts";
import { Link, useLocation } from "react-router-dom";
import { FavoriteButton } from "../favorites/FavoriteButton";
import { formatMoney, formatStartsAt } from "./formatters";

export function EventCard({ event }: { event: Event }) {
  const { search } = useLocation();

  return (
    <li className="card">
      <div>
        {/* state потрібен, щоб "До каталогу" повернула ті самі фільтри */}
        <Link to={`/events/${event.id}`} state={{ search }}>
          {event.title}
        </Link>
        <p>
          {event.venue.city}, {formatStartsAt(event.startsAt)} · від {formatMoney(event.minPrice)}
        </p>
      </div>
      <FavoriteButton eventId={event.id} title={event.title} />
    </li>
  );
}
