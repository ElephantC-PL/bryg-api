import type { FastifyPluginAsync } from 'fastify';
import { eq } from 'drizzle-orm';

import { db } from '../db/index.js';
import { users } from '../db/schema.js';

const usersRoutes: FastifyPluginAsync = async (app) => {
  app.get<{ Params: { number: string } }>('/:number', async (request, reply) => {
    const userNumber = Number(request.params.number);

    if (!Number.isSafeInteger(userNumber) || userNumber <= 0) {
      return reply.code(400).send({
        error: 'Nieprawidłowy numer użytkownika',
      });
    }

    const [user] = await db
      .select({
        id: users.id,
        number: users.number,
        firstName: users.firstName,
        lastName: users.lastName,
        userType: users.userType,
      })
      .from(users)
      .where(eq(users.number, userNumber))
      .limit(1);

    if (!user) {
      return reply.code(404).send({
        error: 'Nie znaleziono użytkownika',
      });
    }

    return user;
  });
};

export default usersRoutes;