import type { FastifyInstance } from 'fastify';
import { only, type User } from '../../http.ts';
import { int, obj, params } from '../../schemas.ts';
import * as repo from './repository.ts';
import { assertFound, assertValidRange } from './service.ts';

const date = { type: 'string', format: 'date-time' };
const format = { enum: ['online', 'offline'] };
const slot = obj({ startsAt: date, endsAt: date, format });
const query = {
  type: 'object',
  properties: {
    page: int,
    format,
    teacherId: int,
    departmentId: int,
    disciplineId: int,
    date: { type: 'string', format: 'date' },
  },
};
type Id = { id: number };
const me = (req: { user: unknown }) => (req.user as User).id;

export async function slots(app: FastifyInstance) {
  const onRequest = only('teacher');
  app.get<{ Querystring: repo.SlotQuery }>('/api/slots', { schema: { querystring: query } }, async (req) =>
    repo.search(req.query),
  );
  app.get<{ Querystring: { page?: number } }>(
    '/api/teacher/slots',
    { onRequest, schema: { querystring: { type: 'object', properties: { page: int } } } },
    async (req) => repo.listOwn(me(req), req.query.page ?? 1),
  );
  app.post<{ Body: repo.SlotData }>('/api/teacher/slots', { onRequest, schema: { body: slot } }, async (req, reply) => {
    assertValidRange(req.body.startsAt, req.body.endsAt);
    return reply.code(201).send(await repo.insert(me(req), req.body));
  });
  app.put<{ Params: Id; Body: repo.SlotData }>(
    '/api/teacher/slots/:id',
    { onRequest, schema: { params, body: slot } },
    async (req, reply) => {
      assertValidRange(req.body.startsAt, req.body.endsAt);
      assertFound(await repo.update(req.params.id, me(req), req.body));
      return reply.code(204).send();
    },
  );
  app.delete<{ Params: Id }>('/api/teacher/slots/:id', { onRequest, schema: { params } }, async (req, reply) => {
    assertFound(await repo.remove(req.params.id, me(req)));
    return reply.code(204).send();
  });
  app.patch<{ Params: Id; Body: { attended: boolean } }>(
    '/api/teacher/bookings/:id',
    { onRequest, schema: { params, body: obj({ attended: { type: 'boolean' } }) } },
    async (req, reply) => {
      assertFound(await repo.mark(req.params.id, me(req), req.body.attended));
      return reply.code(204).send();
    },
  );
}
