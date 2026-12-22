import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";

const DELAY_MS = 400;

interface Props {
  value: string;
  onSearch: (value: string) => void;
}

export function SearchInput({ value, onSearch }: Props) {
  const location = useLocation();
  const timer = useRef<number | undefined>(undefined);

  // draft - лише те, що зараз у полі. Фільтр живе в URL
  const [draft, setDraft] = useState(value);
  const [seenValue, setSeenValue] = useState(value);

  // URL змінився ззовні ("назад", "скинути") - підтягуємо в поле
  if (value !== seenValue) {
    setSeenValue(value);
    if (value !== draft.trim()) setDraft(value);
  }

  // після переходу старий таймер не має перезаписати новий URL
  useEffect(() => () => window.clearTimeout(timer.current), [location.key]);

  // Затримка стоїть ДО оновлення ключа, а не всередині queryFn: ключ змінюється
  // одразу, тож пауза в queryFn все одно створила б запис кеша і запит
  // на кожну літеру, просто з запізненням.
  function handleChange(next: string) {
    setDraft(next);

    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => onSearch(next.trim()), DELAY_MS);
  }

  return (
    <label>
      Назва
      <input
        type="search"
        value={draft}
        maxLength={100}
        placeholder="Пошук події"
        onChange={(e) => handleChange(e.target.value)}
      />
    </label>
  );
}
