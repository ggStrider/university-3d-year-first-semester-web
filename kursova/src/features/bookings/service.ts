// Бізнес-логіка: не знає ні про HTTP, ні про SQL
import { DomainError } from '../../errors.ts';

export type Slot = { id: number; starts_at: Date; ends_at: Date };
export type Booking = { id: number; slot_id: number };
export type NewBooking = { studentId: number; slotId: number; topic: string; key: string };

export interface BookingTx {
  lockStudent(studentId: number): Promise<void>;
  findByKey(studentId: number, key: string): Promise<Booking | undefined>;
  lockFutureSlot(slotId: number): Promise<Slot | undefined>;
  isTaken(slotId: number): Promise<boolean>;
  hasOverlap(studentId: number, slot: Slot): Promise<boolean>;
  insert(data: NewBooking): Promise<Booking>;
}
export type Transaction = <R>(work: (tx: BookingTx) => Promise<R>) => Promise<R>;

export const createBook = (transaction: Transaction) => (data: NewBooking) =>
  transaction(async (tx) => {
    await tx.lockStudent(data.studentId);
    const old = await tx.findByKey(data.studentId, data.key);
    if (old) {
      if (old.slot_id !== data.slotId) throw new DomainError('key-reused');
      return old;
    }
    const slot = await tx.lockFutureSlot(data.slotId);
    if (!slot) throw new DomainError('not-found');
    if (await tx.isTaken(slot.id)) throw new DomainError('slot-taken');
    if (await tx.hasOverlap(data.studentId, slot)) throw new DomainError('time-conflict');
    return tx.insert(data);
  });
