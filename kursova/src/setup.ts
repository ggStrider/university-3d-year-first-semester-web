import { readFile } from 'node:fs/promises';
import bcrypt from 'bcryptjs';
import { pool } from './db.ts';

const done = await pool.query("SELECT to_regclass('users') AS t");
if (!done.rows[0].t) {
  const c = await pool.connect();
  try {
    await c.query('BEGIN');
    await c.query(await readFile('db/001_init.sql', 'utf8'));
    const hash = await bcrypt.hash('password123', 10);
    await c.query(`INSERT INTO departments(name) VALUES ('ІКС'), ('Математики')`);
    await c.query(`INSERT INTO disciplines(name) SELECT 'Дисципліна ' || g FROM generate_series(1,15) g`);
    await c.query(
      `INSERT INTO users(email,password_hash,full_name,role)
      SELECT 'teacher'||g||'@example.com', $1, 'Викладач '||g, 'teacher' FROM generate_series(1,30) g`,
      [hash],
    );
    await c.query(
      `INSERT INTO users(email,password_hash,full_name)
      SELECT 'student'||g||'@example.com', $1, 'Студент '||g FROM generate_series(1,300) g`,
      [hash],
    );
    await c.query(`INSERT INTO teachers SELECT id, 1 + id % 2 FROM users WHERE role='teacher'`);
    await c.query(
      `INSERT INTO teacher_disciplines SELECT user_id, 1 + (user_id + k) % 15 FROM teachers, generate_series(0,1) k`,
    );
    await c.query(`INSERT INTO slots(teacher_id,starts_at,ends_at,format)
      SELECT user_id, date_trunc('day',now()) + d*interval '1 day' + interval '10 hours',
             date_trunc('day',now()) + d*interval '1 day' + interval '10 hours 30 minutes',
             CASE WHEN d%2=0 THEN 'online' ELSE 'offline' END
      FROM teachers, generate_series(1,34) d`);
    await c.query('COMMIT');
    console.log('База готова');
  } catch (e) {
    await c.query('ROLLBACK');
    throw e;
  } finally {
    c.release();
  }
}
await pool.query('CREATE TABLE IF NOT EXISTS migrations(name text PRIMARY KEY)');
const m = await pool.connect();
try {
  await m.query('BEGIN');
  const ins = await m.query("INSERT INTO migrations VALUES ('002') ON CONFLICT DO NOTHING");
  if (ins.rowCount) await m.query(await readFile('db/002_attendance.sql', 'utf8'));
  await m.query('COMMIT');
} catch (e) {
  await m.query('ROLLBACK');
  throw e;
} finally {
  m.release();
}
await pool.query(
  `INSERT INTO users(email,password_hash,full_name,role)
  VALUES ('admin@example.com',$1,'Адміністратор','admin') ON CONFLICT DO NOTHING`,
  [await bcrypt.hash('password123', 10)],
);
await pool.end();
