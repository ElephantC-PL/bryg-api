
import { sql, asc } from 'drizzle-orm';
import { db } from '../db/index.js';
import { lines } from '../db/schema.js';
import { FastifyPluginAsync } from 'fastify';

const linesRoutes: FastifyPluginAsync = async (app) => {
    app.get('/', async () => {
        return db
            .select({
                id: lines.id,
                name: lines.name,
                type: lines.type,
            })
            .from(lines)
            .orderBy(
                sql`regexp_replace(${lines.name}, '[0-9]', '', 'g')`,
                sql`COALESCE(NULLIF(regexp_replace(${lines.name}, '[^0-9]', '', 'g'), ''), '0')::integer`,
                asc(lines.name)
            );
    });
};

export default linesRoutes;
