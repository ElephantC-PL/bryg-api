import type { FastifyPluginAsync } from 'fastify';
import { asc } from 'drizzle-orm';
import { db } from '../db/index.js';
import { lines } from '../db/schema.js';

const linesRoutes: FastifyPluginAsync = async (app) => {
  app.get('/', async () => {
    return db
      .select({
        id: lines.id,
        name: lines.name,
        type: lines.type,
      })
      .from(lines)
      .orderBy(asc(lines.name));
  });
};

export default linesRoutes;