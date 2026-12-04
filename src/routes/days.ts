import type { FastifyPluginAsync } from 'fastify';
import { and, eq, asc } from 'drizzle-orm';

import { db } from '../db/index.js';
import { days, months } from '../db/schema.js';

const daysRoutes: FastifyPluginAsync = async (app) => {
  app.get<{
    Querystring: {
      month: string;
      year: string;
    };
  }>('/', async (request, reply) => {
    const month = Number(request.query.month);
    const year = Number(request.query.year);

    if (
      !Number.isInteger(month) ||
      month < 1 ||
      month > 12 ||
      !Number.isInteger(year) ||
      year < 1
    ) {
      return reply.code(400).send({
        error: 'Nieprawidłowy miesiąc lub rok',
      });
    }

    const result = await db
      .select({
        id: days.id,
        day: days.day,
        dayOfWeek: days.dayOfWeek,
        dayType: days.dayType,
      })
      .from(days)
      .innerJoin(months, eq(days.monthId, months.id))
      .where(
        and(
          eq(months.monthNumber, month),
          eq(months.year, year),
        ),
      )
      .orderBy(asc(days.day));

    return result;
  });
};

export default daysRoutes;