import { pool } from '../../db.ts';

export type Catalog = 'departments' | 'disciplines';
export const list = async (t: Catalog) => (await pool.query(`SELECT * FROM ${t} ORDER BY id`)).rows;
export const add = async (t: Catalog, name: string) =>
  (await pool.query(`INSERT INTO ${t}(name) VALUES ($1) RETURNING *`, [name])).rows[0];
export const remove = async (t: Catalog, id: number) =>
  !!(await pool.query(`DELETE FROM ${t} WHERE id=$1`, [id])).rowCount;
export const teachers = async () =>
  (await pool.query('SELECT u.id, u.full_name AS name FROM teachers t JOIN users u ON u.id=t.user_id ORDER BY u.id'))
    .rows;
export const users = async (page: number) =>
  (await pool.query('SELECT id, email, full_name, role FROM users ORDER BY id LIMIT 20 OFFSET $1', [(page - 1) * 20]))
    .rows;
export const makeTeacher = async (id: number, departmentId: number) =>
  !!(
    await pool.query(
      `WITH u AS (UPDATE users SET role='teacher' WHERE id=$1 AND role<>'admin' RETURNING id)
     INSERT INTO teachers SELECT id, $2 FROM u ON CONFLICT (user_id) DO UPDATE SET department_id=$2`,
      [id, departmentId],
    )
  ).rowCount;
export const link = async (teacher: number, discipline: number) => {
  await pool.query('INSERT INTO teacher_disciplines VALUES ($1,$2) ON CONFLICT DO NOTHING', [teacher, discipline]);
};
export const unlink = async (teacher: number, discipline: number) =>
  !!(
    await pool.query('DELETE FROM teacher_disciplines WHERE teacher_id=$1 AND discipline_id=$2', [teacher, discipline])
  ).rowCount;
