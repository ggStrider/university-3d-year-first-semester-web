import bcrypt from 'bcryptjs';
import { DomainError } from '../../errors.ts';
import * as repo from './repository.ts';

export async function register(email: string, password: string, fullName: string) {
  const id = await repo.create(email.toLowerCase(), await bcrypt.hash(password, 10), fullName);
  if (!id) throw new DomainError('email-taken');
  return { id };
}
export async function checkCredentials(email: string, password: string) {
  const user = await repo.findByEmail(email.toLowerCase());
  if (!user || !(await bcrypt.compare(password, user.password_hash))) throw new DomainError('bad-credentials');
  return { id: user.id, role: user.role };
}
