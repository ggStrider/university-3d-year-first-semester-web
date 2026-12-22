import { SeatStatus } from "@prisma/client";

/**
 * Місце доступне, якщо воно FREE або HELD із простроченим резервом.
 * Друга половина - "лінивий" спосіб: прибиральник прокидається раз на хвилину,
 * а покупець дивиться на карту просто зараз.
 *
 * Тільки для ПОКАЗУ. У резерв таку умову не ставити: лічильник availableSeats
 * за прострочене місце вже зменшено, і друге зменшення роз'їде його з фактом
 */
export function isSeatAvailable(
  seat: { status: SeatStatus; holdExpiresAt: Date | null },
  now: Date,
): boolean {
  if (seat.status === SeatStatus.FREE) return true;
  if (seat.status !== SeatStatus.HELD || !seat.holdExpiresAt) return false;

  return seat.holdExpiresAt < now;
}
