import { useEffect, useState } from "react";

/** Скільки секунд лишилося до моменту, який прислав сервер */
export function useCountdown(deadlineIso: string): number {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);

    // НЕ прибирати: без цього інтервал тікає і після переходу на іншу сторінку
    return () => window.clearInterval(timer);
  }, []);

  return Math.max(0, Math.ceil((Date.parse(deadlineIso) - now) / 1000));
}
