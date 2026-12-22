import type { Problem } from "@eventhub/contracts";

export function titleOf(error: unknown): string {
  if (typeof error === "object" && error !== null && "title" in error) {
    return String((error as Problem).title);
  }

  // сюди потрапляє, наприклад, вимкнений бекенд: відповіді немає взагалі
  return "Не вдалося завантажити дані";
}

export function shouldRetry(failureCount: number, error: unknown): boolean {
  const status = (error as Partial<Problem> | null)?.status;

  // 400 чи 404 від повтору не виправляться
  if (status && status < 500) return false;

  return failureCount < 2;
}
