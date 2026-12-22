import type { FastifyInstance } from 'fastify';
import { auth, problem, type User } from '../../http.ts';
import { cancel, listByStudent, transaction } from './repository.ts';
import { createBook } from './service.ts';

const id = { type: 'integer', minimum: 1, maximum: 2147483647 };
const str = { type: 'string', minLength: 1, maxLength: 200 };
const book = createBook(transaction);

export async function bookings(app: FastifyInstance) {
  app.post<{ Body: { slotId: number; topic: string }; Headers: { 'idempotency-key': string } }>(
    '/api/bookings',
    {
      onRequest: auth,
      schema: {
        body: {
          type: 'object',
          required: ['slotId', 'topic'],
          additionalProperties: false,
          properties: { slotId: id, topic: str },
        },
        headers: { type: 'object', required: ['idempotency-key'], properties: { 'idempotency-key': str } },
      },
    },
    async (req, reply) => {
      const user = req.user as User;
      if (user.role !== 'student') return problem(reply, 403, 'forbidden');
      const data = { ...req.body, studentId: user.id, key: req.headers['idempotency-key'] };
      return reply.code(201).send(await book(data));
    },
  );

  app.get<{ Querystring: { page?: number } }>(
    '/api/bookings',
    { onRequest: auth, schema: { querystring: { type: 'object', properties: { page: id } } } },
    async (req) => listByStudent((req.user as User).id, req.query.page ?? 1),
  );

  app.delete<{ Params: { id: number } }>(
    '/api/bookings/:id',
    { onRequest: auth, schema: { params: { type: 'object', properties: { id } } } },
    async (req, reply) =>
      (await cancel(req.params.id, (req.user as User).id)) ? reply.code(204).send() : problem(reply, 404, 'not-found'),
  );
}
