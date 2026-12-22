import { pool } from '../../db.ts';

export type SlotQuery = {
  page?: number;
  format?: string;
  teacherId?: number;
  departmentId?: number;
  disciplineId?: number;
  date?: string;
};
export type SlotData = { startsAt: string; endsAt: string; format: string };

export async function search(q: SlotQuery) {
  const r = await pool.query(
    `SELECT s.id, s.starts_at, s.ends_at, s.format, u.full_name AS teacher
     FROM slots s JOIN users u ON u.id=s.teacher_id JOIN teachers t ON t.user_id=s.teacher_id
     WHERE s.starts_at > now() AND ($1::text IS NULL OR s.format=$1)
       AND ($2::int IS NULL OR s.teacher_id=$2) AND ($3::int IS NULL OR t.department_id=$3)
       AND ($4::int IS NULL OR EXISTS (SELECT 1 FROM teacher_disciplines d WHERE d.teacher_id=t.user_id AND d.discipline_id=$4))
       AND ($5::date IS NULL OR (s.starts_at AT TIME ZONE 'Europe/Kyiv')::date=$5)
       AND NOT EXISTS (SELECT 1 FROM bookings b WHERE b.slot_id=s.id AND b.status='active')
     ORDER BY s.starts_at, s.id LIMIT 20 OFFSET $6`,
    [q.format, q.teacherId, q.departmentId, q.disciplineId, q.date, ((q.page ?? 1) - 1) * 20].map((v) => v ?? null),
  );
  return r.rows;
}
export const listOwn = async (teacher: number, page: number) =>
  (
    await pool.query(
      `SELECT s.id, s.starts_at, s.ends_at, s.format, b.id AS booking_id, b.topic, b.attended, u.full_name AS student
     FROM slots s LEFT JOIN bookings b ON b.slot_id=s.id AND b.status='active'
     LEFT JOIN users u ON u.id=b.student_id WHERE s.teacher_id=$1 ORDER BY s.starts_at, s.id LIMIT 20 OFFSET $2`,
      [teacher, (page - 1) * 20],
    )
  ).rows;
export const insert = async (teacher: number, s: SlotData) =>
  (
    await pool.query('INSERT INTO slots(teacher_id,starts_at,ends_at,format) VALUES ($1,$2,$3,$4) RETURNING id', [
      teacher,
      s.startsAt,
      s.endsAt,
      s.format,
    ])
  ).rows[0];
export const update = async (id: number, teacher: number, s: SlotData) =>
  !!(
    await pool.query(
      `UPDATE slots s SET starts_at=$1, ends_at=$2, format=$3 WHERE id=$4 AND teacher_id=$5
     AND NOT EXISTS (SELECT 1 FROM bookings b WHERE b.slot_id=s.id AND b.status='active')`,
      [s.startsAt, s.endsAt, s.format, id, teacher],
    )
  ).rowCount;
export const remove = async (id: number, teacher: number) =>
  !!(await pool.query('DELETE FROM slots WHERE id=$1 AND teacher_id=$2', [id, teacher])).rowCount;
export const mark = async (bookingId: number, teacher: number, attended: boolean) =>
  !!(
    await pool.query(
      `UPDATE bookings b SET attended=$1 FROM slots s WHERE b.id=$2 AND s.id=b.slot_id AND s.teacher_id=$3 AND b.status='active'`,
      [attended, bookingId, teacher],
    )
  ).rowCount;
