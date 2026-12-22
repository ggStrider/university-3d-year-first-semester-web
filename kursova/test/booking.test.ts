import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { pool } from '../src/db.ts';
import { createBook } from '../src/features/bookings/service.ts';
import { transaction } from '../src/features/bookings/repository.ts';

const book = createBook(transaction);
after(() => pool.end());
test('лише один із двох одночасних записів успішний', async () => {
  const slot = (
    await pool.query(`SELECT id FROM slots s WHERE starts_at > now()
    AND NOT EXISTS (SELECT 1 FROM bookings b WHERE b.slot_id=s.id) LIMIT 1`)
  ).rows[0];
  const users = (
    await pool.query(`SELECT id FROM users u WHERE role='student'
    AND NOT EXISTS (SELECT 1 FROM bookings b WHERE b.student_id=u.id) LIMIT 2`)
  ).rows;
  const r = await Promise.allSettled(
    users.map((u) => book({ studentId: u.id, slotId: slot.id, topic: 'тест', key: `t-${u.id}` })),
  );
  assert.equal(r.filter((x) => x.status === 'fulfilled').length, 1);
  await pool.query('DELETE FROM bookings WHERE slot_id=$1', [slot.id]);
});
