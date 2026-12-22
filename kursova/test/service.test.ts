import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createBook, type BookingTx } from '../src/features/bookings/service.ts';

const data = { studentId: 1, slotId: 2, topic: 't', key: 'k' };
const run = (changes: Partial<BookingTx>) => {
  const tx: BookingTx = {
    lockStudent: async () => {},
    findByKey: async () => undefined,
    lockFutureSlot: async () => ({ id: 2, starts_at: new Date(), ends_at: new Date() }),
    isTaken: async () => false,
    hasOverlap: async () => false,
    insert: async () => ({ id: 10, slot_id: 2 }),
    ...changes,
  };
  return createBook((work) => work(tx))(data);
};

test('створює запис', async () => assert.equal((await run({})).id, 10));
test('повтор повертає попередній запис', async () =>
  assert.equal((await run({ findByKey: async () => ({ id: 7, slot_id: 2 }) })).id, 7));
test('відхиляє порушення правил', async () => {
  await assert.rejects(run({ findByKey: async () => ({ id: 7, slot_id: 3 }) }), { code: 'key-reused' });
  await assert.rejects(run({ lockFutureSlot: async () => undefined }), { code: 'not-found' });
  await assert.rejects(run({ isTaken: async () => true }), { code: 'slot-taken' });
  await assert.rejects(run({ hasOverlap: async () => true }), { code: 'time-conflict' });
});
