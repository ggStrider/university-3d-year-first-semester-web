import type { FastifyInstance } from 'fastify';
import { only } from '../../http.ts';
import { int, obj, params } from '../../schemas.ts';
import { assertFound } from '../slots/service.ts';
import * as repo from './repository.ts';

type Id = { id: number };
type Link = { id: number; disciplineId: number };

export async function admin(app: FastifyInstance) {
  const onRequest = only('admin');
  for (const table of ['departments', 'disciplines'] as const) {
    const body = obj({ name: { type: 'string', minLength: 1, maxLength: 100 } });
    app.get(`/api/${table}`, async () => repo.list(table));
    app.post<{ Body: { name: string } }>(`/api/admin/${table}`, { onRequest, schema: { body } }, async (req, reply) =>
      reply.code(201).send(await repo.add(table, req.body.name)),
    );
    app.delete<{ Params: Id }>(`/api/admin/${table}/:id`, { onRequest, schema: { params } }, async (req, reply) => {
      assertFound(await repo.remove(table, req.params.id));
      return reply.code(204).send();
    });
  }
  app.get('/api/teachers', async () => repo.teachers());
  app.get<{ Querystring: { page?: number } }>(
    '/api/admin/users',
    { onRequest, schema: { querystring: { type: 'object', properties: { page: int } } } },
    async (req) => repo.users(req.query.page ?? 1),
  );
  app.put<{ Params: Id; Body: { departmentId: number } }>(
    '/api/admin/users/:id/teacher',
    { onRequest, schema: { params, body: obj({ departmentId: int }) } },
    async (req, reply) => {
      assertFound(await repo.makeTeacher(req.params.id, req.body.departmentId));
      return reply.code(204).send();
    },
  );
  const path = '/api/admin/teachers/:id/disciplines/:disciplineId';
  app.put<{ Params: Link }>(path, { onRequest, schema: { params } }, async (req, reply) => {
    await repo.link(req.params.id, req.params.disciplineId);
    return reply.code(204).send();
  });
  app.delete<{ Params: Link }>(path, { onRequest, schema: { params } }, async (req, reply) => {
    assertFound(await repo.unlink(req.params.id, req.params.disciplineId));
    return reply.code(204).send();
  });
}
