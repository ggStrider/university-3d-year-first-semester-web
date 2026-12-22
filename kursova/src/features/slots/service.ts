import { DomainError } from '../../errors.ts';

export function assertValidRange(startsAt: string, endsAt: string) {
  if (new Date(endsAt) <= new Date(startsAt)) throw new DomainError('bad-request');
}
export function assertFound(found: boolean) {
  if (!found) throw new DomainError('not-found');
}
