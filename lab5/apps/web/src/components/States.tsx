import { titleOf } from "../api/errors";

// Скелетон повторює форму карток, а не крутиться по центру
export function EventListSkeleton() {
  return (
    <ul className="event-list" aria-busy="true" aria-label="Завантаження подій">
      {[1, 2, 3].map((i) => (
        <li key={i} className="card skeleton">
          <span />
          <span />
        </li>
      ))}
    </ul>
  );
}

export function ErrorState({ error, onRetry }: { error: unknown; onRetry: () => void }) {
  return (
    <div className="state state--error" role="alert">
      <p>{titleOf(error)}</p>
      <button type="button" onClick={onRetry}>
        Спробувати ще раз
      </button>
    </div>
  );
}

export function EmptyState({ onReset }: { onReset?: (() => void) | undefined }) {
  return (
    <div className="state" role="status">
      <p>{onReset ? "За цими фільтрами подій немає." : "Подій поки немає."}</p>
      {onReset && (
        <button type="button" onClick={onReset}>
          Скинути фільтри
        </button>
      )}
    </div>
  );
}
