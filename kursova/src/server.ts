import Fastify from 'fastify';
import jwt from '@fastify/jwt';
import { pool } from './db.ts';
import fastifyStatic from '@fastify/static';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { authRoutes } from './features/auth/routes.ts';
import { slots } from './features/slots/routes.ts';
import { admin } from './features/admin/routes.ts';
import { DomainError } from './errors.ts';
import { bookings } from './features/bookings/routes.ts';
import { problem } from './http.ts';

const secret = process.env.JWT_SECRET;
if (!secret) throw new Error('JWT_SECRET не задано');
const app = Fastify({ logger: { redact: ['req.headers.authorization'] } });
await app.register(jwt, { secret, sign: { expiresIn: '1h' } });

app.addHook('onRequest', async (req, reply) => {
  reply.header('x-request-id', req.id);
});
app.setNotFoundHandler((req, reply) => problem(reply, 404, 'not-found'));
app.setErrorHandler((err: Error & { statusCode?: number }, req, reply) => {
  if (err instanceof DomainError)
    return problem(
      reply,
      { 'not-found': 404, 'bad-credentials': 401, 'bad-request': 400 }[err.code as string] ?? 409,
      err.code,
    );
  const pgCode = (err as { code?: string }).code;
  if (['23P01', '23505', '23503', '23514'].includes(pgCode ?? '')) return problem(reply, 409, 'conflict');
  const status = err.statusCode ?? 500;
  if (status >= 500) req.log.error(err);
  return problem(reply, status, status >= 500 ? 'internal' : 'bad-request');
});
app.get('/health', async () => {
  await pool.query('SELECT 1');
  return { ok: true };
});

await app.register(bookings);
await app.register(authRoutes);
await app.register(slots);
await app.register(admin);
if (existsSync('dist')) await app.register(fastifyStatic, { root: resolve('dist') });
await app.listen({ port: Number(process.env.PORT ?? 3000), host: '0.0.0.0' });
