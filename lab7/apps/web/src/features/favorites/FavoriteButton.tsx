import { useFavorites, useToggleFavorite } from "./useFavorites";

export function FavoriteButton({ eventId, title }: { eventId: string; title: string }) {
  const favorites = useFavorites();
  const toggle = useToggleFavorite(eventId);
  const isFavorite = favorites.data?.includes(eventId) ?? false;

  return (
    <div className="favorite">
      <button
        type="button"
        aria-pressed={isFavorite}
        aria-label={`Обране: ${title}`}
        disabled={!favorites.data || toggle.isPending}
        onClick={() => toggle.mutate(!isFavorite)}
      >
        {isFavorite ? "★" : "☆"}
      </button>
      {toggle.isError && <span role="alert">Не вдалося зберегти</span>}
    </div>
  );
}
