import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import type { FormEvent } from "react";
import { Link, useParams } from "react-router-dom";
import type { Event } from "@eventhub/contracts";
import { titleOf } from "../../api/errors";
import { fetchOwnEvent, updateOwnEvent } from "../../api/queries";
import { eventKeys, organizerKeys } from "../../api/queryKeys";
import { ErrorState, EventListSkeleton } from "../../components/States";

export function EditEventPage() {
  const { eventId = "" } = useParams<{ eventId: string }>();

  const { data, isPending, isError, error, refetch } = useQuery({
    queryKey: organizerKeys.detail(eventId),
    queryFn: () => fetchOwnEvent(eventId),
  });

  return (
    <>
      <Link className="back" to="/organizer">
        ← До моїх подій
      </Link>

      {isPending && <EventListSkeleton />}
      {isError && !data && <ErrorState error={error} onRetry={() => void refetch()} />}
      {/* key: для іншої події форма створюється заново зі своїми значеннями */}
      {data && <EventForm key={data.id} event={data} />}
    </>
  );
}

// datetime-local працює з місцевим часом без поясу
function toLocalInput(iso: string): string {
  const date = new Date(iso);
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);

  return local.toISOString().slice(0, 16);
}

function EventForm({ event }: { event: Event }) {
  const queryClient = useQueryClient();

  const [title, setTitle] = useState(event.title);
  const [description, setDescription] = useState(event.description ?? "");
  const [startsAt, setStartsAt] = useState(toLocalInput(event.startsAt));
  const [price, setPrice] = useState(String(event.minPrice.amount / 100));
  const [seats, setSeats] = useState(String(event.availableSeats));

  const save = useMutation({
    mutationFn: () =>
      updateOwnEvent(event.id, {
        title,
        description: description.trim() || null,
        startsAt: new Date(startsAt).toISOString(),
        minPriceCents: Math.round(Number(price) * 100),
        availableSeats: Number(seats),
      }),

    onSuccess: () => {
      // за префіксом: каталог, сторінка події й кабінет перечитають дані
      void queryClient.invalidateQueries({ queryKey: eventKeys.all });
      void queryClient.invalidateQueries({ queryKey: organizerKeys.all });
    },
  });

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    save.mutate();
  }

  return (
    <form className="auth-form event-form" onSubmit={handleSubmit}>
      <h2>Редагування події</h2>

      <label>
        Назва
        <input
          required
          minLength={3}
          maxLength={200}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
      </label>

      <label>
        Опис
        <textarea
          rows={4}
          maxLength={2000}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
      </label>

      <label>
        Початок
        <input
          type="datetime-local"
          required
          value={startsAt}
          onChange={(e) => setStartsAt(e.target.value)}
        />
      </label>

      <label>
        Ціна від, грн
        <input
          type="number"
          required
          min={0}
          step="0.01"
          value={price}
          onChange={(e) => setPrice(e.target.value)}
        />
      </label>

      <label>
        Вільних місць
        <input
          type="number"
          required
          min={0}
          step={1}
          value={seats}
          onChange={(e) => setSeats(e.target.value)}
        />
      </label>

      {save.isError && <p role="alert">{titleOf(save.error)}</p>}
      {save.isSuccess && <p role="status">Збережено.</p>}

      <button type="submit" disabled={save.isPending}>
        Зберегти
      </button>
    </form>
  );
}
