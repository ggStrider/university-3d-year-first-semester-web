import type { FastifyReply, FastifyRequest } from 'fastify';
import { roleOf } from './features/auth/repository.ts';

export type User = { id: number; role: string };
export const problem = (reply: FastifyReply, status: number, type: string) =>
  reply
    .code(status)
    .type('application/problem+json')
    .send({ type: `/problems/${type}`, title: type, status });
export const auth = async (req: FastifyRequest) => {
  await req.jwtVerify();
};
export const only = (role: string) => async (req: FastifyRequest, reply: FastifyReply) => {
  await req.jwtVerify();
  if ((await roleOf((req.user as User).id)) !== role) return problem(reply, 403, 'forbidden');
};
