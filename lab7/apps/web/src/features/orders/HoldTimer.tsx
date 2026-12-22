import { useCountdown } from "./useCountdown";

// Таймер нічого не вирішує: чи живий резерв, каже тільки сервер
export function HoldTimer({ deadline }: { deadline: string }) {
  const left = useCountdown(deadline);
  if (left === 0) return <p role="alert">Час вийшов</p>;

  const seconds = String(left % 60).padStart(2, "0");

  return (
    <p>
      Місця тримаються ще {Math.floor(left / 60)}:{seconds}
    </p>
  );
}
