import type { FastifyInstance } from 'fastify';
import { obj, str } from '../../schemas.ts';
import { checkCredentials, register } from './service.ts';

export async function authRoutes(app: FastifyInstance) {
  const password = { type: 'string', minLength: 8, maxLength: 72 };
  app.post<{ Body: { email: string; password: string; fullName: string } }>(
    '/api/register',
    { schema: { body: obj({ email: str, password, fullName: str }) } },
    async (req, reply) => reply.code(201).send(await register(req.body.email, req.body.password, req.body.fullName)),
  );
  app.post<{ Body: { email: string; password: string } }>(
    '/api/login',
    { schema: { body: obj({ email: str, password: str }) } },
    async (req) => ({ token: app.jwt.sign(await checkCredentials(req.body.email, req.body.password)) }),
  );
}
