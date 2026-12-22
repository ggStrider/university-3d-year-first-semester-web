import type pg from 'pg';
import { pool } from '../../db.ts';
import type { BookingTx, Transaction } from './service.ts';

const active = "status='active'";
const queries = (c: pg.PoolClient): BookingTx => ({
  async lockStudent(id) {
    await c.query('SELECT id FROM users WHERE id=$1 FOR UPDATE', [id]);
  },
  async findByKey(id, key) {
    return (await c.query('SELECT * FROM bookings WHERE student_id=$1 AND idempotency_key=$2', [id, key])).rows[0];
  },
  async lockFutureSlot(id) {
    return (await c.query('SELECT * FROM slots WHERE id=$1 AND starts_at > now() FOR UPDATE', [id])).rows[0];
  },
  async isTaken(id) {
    return !!(await c.query(`SELECT 1 FROM bookings WHERE slot_id=$1 AND ${active}`, [id])).rowCount;
  },
  async hasOverlap(id, slot) {
    const r = await c.query(
      `SELECT 1 FROM bookings b JOIN slots s ON s.id=b.slot_id
       WHERE b.student_id=$1 AND b.${active} AND s.starts_at < $3 AND s.ends_at > $2`,
      [id, slot.starts_at, slot.ends_at],
    );
    return !!r.rowCount;
  },
  async insert(d) {
    const r = await c.query(
      'INSERT INTO bookings(slot_id,student_id,topic,idempotency_key) VALUES ($1,$2,$3,$4) RETURNING *',
      [d.slotId, d.studentId, d.topic, d.key],
    );
    return r.rows[0];
  },
});

export const transaction: Transaction = async (work) => {
  const c = await pool.connect();
  try {
    await c.query('BEGIN');
    const result = await work(queries(c));
    await c.query('COMMIT');
    return result;
  } catch (e) {
    await c.query('ROLLBACK');
    throw e;
  } finally {
    c.release();
  }
};

export const listByStudent = async (id: number, page: number) =>
  (
    await pool.query('SELECT * FROM bookings WHERE student_id=$1 ORDER BY id DESC LIMIT 20 OFFSET $2', [
      id,
      (page - 1) * 20,
    ])
  ).rows;

export const cancel = async (bookingId: number, studentId: number) =>
  !!(
    await pool.query(`UPDATE bookings SET status='cancelled' WHERE id=$1 AND student_id=$2 AND ${active}`, [
      bookingId,
      studentId,
    ])
  ).rowCount;
