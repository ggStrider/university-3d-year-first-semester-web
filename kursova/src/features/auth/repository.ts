import { pool } from '../../db.ts';

export const create = async (email: string, hash: string, name: string): Promise<number | undefined> =>
  (
    await pool.query(
      'INSERT INTO users(email,password_hash,full_name) VALUES ($1,$2,$3) ON CONFLICT (email) DO NOTHING RETURNING id',
      [email, hash, name],
    )
  ).rows[0]?.id;
export const findByEmail = async (email: string) =>
  (await pool.query('SELECT * FROM users WHERE email=$1', [email])).rows[0];
export const roleOf = async (id: number): Promise<string | undefined> =>
  (await pool.query('SELECT role FROM users WHERE id=$1', [id])).rows[0]?.role;
