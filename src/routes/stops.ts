import type { FastifyPluginAsync } from 'fastify';
import { asc, eq } from 'drizzle-orm';
import { db } from '../db/index.js';
import { stops, stopVariants } from '../db/schema.js';

const stopsRoutes: FastifyPluginAsync = async (app) => {
  // Pobieranie wszystkich przystanków
  app.get('/', async () => {
    return db
      .select({
        id: stops.id,
        name: stops.name,
      })
      .from(stops)
      .orderBy(asc(stops.name));
  });

  // Dodawanie nowego przystanku
  app.post('/', async (request, reply) => {
    const body = request.body as {
      name: string;
    };

    const name = body.name?.trim();

    if (!name) {
      return reply.code(400).send({
        message: 'Nazwa przystanku jest wymagana.',
      });
    }

    const [newStop] = await db
      .insert(stops)
      .values({ name })
      .returning({
        id: stops.id,
        name: stops.name,
      });

    return reply.code(201).send(newStop);
  });

  // Pobieranie wszystkich wariantów przystanków
  app.get('/variants', async () => {
    return db
      .select({
        id: stopVariants.id,
        stopName: stops.name,
        number: stopVariants.name,
      })
      .from(stopVariants)
      .innerJoin(stops, eq(stopVariants.stopId, stops.id))
      .orderBy(asc(stops.name), asc(stopVariants.name));
  });

  app.post('/variants', async (request, reply) => {
  const body = request.body as {
    stopId: number;
    number: string;
  };

  if (!Number.isInteger(body.stopId) || body.stopId <= 0) {
    return reply.code(400).send({
      message: 'Nieprawidłowe ID przystanku.',
    });
  }

  const number = body.number?.trim();

  if (!number) {
    return reply.code(400).send({
      message: 'Numer wariantu jest wymagany.',
    });
  }

  // Sprawdzenie, czy przystanek istnieje
  const [existingStop] = await db
    .select({ id: stops.id })
    .from(stops)
    .where(eq(stops.id, body.stopId))
    .limit(1);

  if (!existingStop) {
    return reply.code(404).send({
      message: 'Nie znaleziono przystanku.',
    });
  }

  // Dodanie wariantu
  const [newVariant] = await db
    .insert(stopVariants)
    .values({
      stopId: body.stopId,
      name: number,
    })
    .returning({
      id: stopVariants.id,
      stopId: stopVariants.stopId,
      number: stopVariants.name,
    });

  return reply.code(201).send(newVariant);
});
};

export default stopsRoutes;