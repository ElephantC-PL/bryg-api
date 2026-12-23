
import Fastify from 'fastify';
import multipart from '@fastify/multipart';
import { sql } from 'drizzle-orm';
import { db, closeDb } from './db/index.js';
import usersRoutes from './routes/users.js';
import daysRoutes from './routes/days.js';
import userScheduleRoutes from './routes/userSchedule.js';
import stopsRoutes from './routes/stops.js';
import brigadesRoutes from './routes/brigades.js';
import linesRoutes from './routes/lines.js';
import pdfRoutes from './routes/pdf.js';
import cors from '@fastify/cors';

const app = Fastify({
  logger: true,
});

await app.register(cors, {
  origin: true,
});

await app.register(multipart, {
    limits: {
        fileSize: 10 * 1024 * 1024, // maksymalnie 10 MB
        files: 1,                   // jeden plik na żądanie
    },
});

await app.register(usersRoutes, {
  prefix: '/api/users',
});

await app.register(daysRoutes, {
  prefix: '/api/days',
});

await app.register(userScheduleRoutes, {
  prefix: '/api/users',
});

await app.register(stopsRoutes, {
  prefix: '/api/stops',
});

await app.register(brigadesRoutes, {
  prefix: '/api/brigades',
});

await app.register(linesRoutes, {
  prefix: '/api/lines',
});

await app.register(pdfRoutes, {
    prefix: '/api/pdf',
});

// Sprawdzenie działania API
app.get('/api/health', async () => {
  return {
    status: 'ok',
    message: 'Bryg API działa!',
    timestamp: new Date().toISOString(),
  };
});

// Sprawdzenie połączenia z bazą danych
app.get('/api/health/db', async (_request, reply) => {
  try {
    const result = await db.execute(
      sql`SELECT current_database() AS database, NOW() AS server_time`
    );

    return {
      status: 'ok',
      message: 'Połączenie z bazą danych działa!',
      database: result.rows[0],
    };
  } catch (error) {
    app.log.error(error);

    return reply.code(503).send({
      status: 'error',
      message: 'Brak połączenia z bazą danych',
    });
  }
});

// Nasz pierwszy endpoint
app.get('/api/hello', async () => {
  return {
    message: 'Hello World!',
  };
});

// Zamykanie połączenia z bazą przy wyłączaniu serwera
app.addHook('onClose', async () => {
  await closeDb();
});

async function start() {
  try {
    await db.execute(sql`SELECT 1`);

    console.log('Połączono z PostgreSQL!');

    await app.listen({
      port: Number(process.env.PORT || 3000),
      host: '0.0.0.0',
    });
  } catch (error) {
    app.log.error(error);
    process.exit(1);
  }
}

start();
