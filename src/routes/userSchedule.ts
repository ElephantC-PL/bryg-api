
import type { FastifyPluginAsync } from 'fastify';
import { getUserSchedule } from '../services/userScheduleService.js';

const userScheduleRoutes: FastifyPluginAsync = async (app) => {
  app.get<{
    Params: {
      number: string;
    };
    Querystring: {
      month: string;
      year: string;
    };
  }>('/:number/schedule', async (request, reply) => {
    const userNumber = Number(request.params.number);
    const month = Number(request.query.month);
    const year = Number(request.query.year);

    if (
      !Number.isSafeInteger(userNumber) ||
      userNumber <= 0 ||
      !Number.isInteger(month) ||
      month < 1 ||
      month > 12 ||
      !Number.isInteger(year) ||
      year < 1
    ) {
      return reply.code(400).send({
        error: 'Nieprawidłowy numer kierowcy, miesiąc lub rok',
      });
    }

    const result = await getUserSchedule(userNumber, month, year);

    if (!result) {
      return reply.code(404).send({
        error: 'Nie znaleziono kierowcy',
      });
    }

    return result;
  });
};

export default userScheduleRoutes;
