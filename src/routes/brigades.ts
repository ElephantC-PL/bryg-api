import type { FastifyPluginAsync } from 'fastify';
import { asc, eq } from 'drizzle-orm';
import { db } from '../db/index.js';
import { lines, 
    brigades, 
    tasks,
  brigadeChanges,
  stopVariants,
  stops, } from '../db/schema.js';

const brigadesRoutes: FastifyPluginAsync = async (app) => {
  app.get('/', async () => {
    const rows = await db
      .select({
        lineId: lines.id,
        lineName: lines.name,
        brigadeId: brigades.id,
        brigadeNumber: brigades.number,
        dayType: brigades.dayType,
      })
      .from(lines)
      .innerJoin(brigades, eq(brigades.lineId, lines.id))
      .orderBy(asc(lines.name), asc(brigades.number));

    const result = new Map<
      number,
      {
        id: number;
        name: string;
        normal: { id: number; number: number }[];
        school_break: { id: number; number: number }[];
        weekend: { id: number; number: number }[];
        holiday: { id: number; number: number }[];
        special: { id: number; number: number }[];
      }
    >();

    for (const row of rows) {
      if (!result.has(row.lineId)) {
        result.set(row.lineId, {
          id: row.lineId,
          name: row.lineName,
          normal: [],
          school_break: [],
          weekend: [],
          holiday: [],
          special: [],
        });
      }

      const line = result.get(row.lineId)!;

      const brigade = {
        id: row.brigadeId,
        number: row.brigadeNumber,
      };

      line[row.dayType].push(brigade);
    }

    return Array.from(result.values());
  });

  
  app.post('/', async (request, reply) => {
    const body = request.body as {
      brigade: {
        number: number;
        lineId: number;
        dayType: 'normal' | 'school_break' | 'weekend' | 'holiday' | 'special';
        schedulePdfUrl: string | null;
      };
      tasks: {
        startTime: string;
        endTime: string;
        shiftType: 'a' | 'b' | 'c' | 'n';
      }[];
      changes: {
        changeType: 'a/b' | 'b/c';
        changeStopId: number;
        changeDirectionId: number | null;
      }[];
    };

    // Podstawowa walidacja
    if (!body.brigade) {
      return reply.code(400).send({
        message: 'Dane brygady są wymagane.',
      });
    }

    if (!Array.isArray(body.tasks) || body.tasks.length < 1 || body.tasks.length > 3) {
      return reply.code(400).send({
        message: 'Brygada musi mieć od 1 do 3 zadań.',
      });
    }

    if (!Array.isArray(body.changes) || body.changes.length < 1 || body.changes.length > 2) {
      return reply.code(400).send({
        message: 'Brygada musi mieć od 1 do 2 zmian.',
      });
    }

    try {
      const result = await db.transaction(async (tx) => {
        // Sprawdzenie istnienia linii
        const [existingLine] = await tx
          .select({ id: lines.id })
          .from(lines)
          .where(eq(lines.id, body.brigade.lineId))
          .limit(1);

        if (!existingLine) {
          throw new Error('LINE_NOT_FOUND');
        }

        // Sprawdzenie przystanków użytych w zmianach
        for (const change of body.changes) {
          const [existingStopVariant] = await tx
            .select({ id: stopVariants.id })
            .from(stopVariants)
            .where(eq(stopVariants.id, change.changeStopId))
            .limit(1);

          if (!existingStopVariant) {
            throw new Error('STOP_VARIANT_NOT_FOUND');
          }

          if (change.changeDirectionId !== null) {
            const [existingDirection] = await tx
              .select({ id: stops.id })
              .from(stops)
              .where(eq(stops.id, change.changeDirectionId))
              .limit(1);

            if (!existingDirection) {
              throw new Error('STOP_NOT_FOUND');
            }
          }
        }

        // 1. Utworzenie brygady
        const [newBrigade] = await tx
          .insert(brigades)
          .values({
            number: body.brigade.number,
            lineId: body.brigade.lineId,
            dayType: body.brigade.dayType,
            schedulePdfUrl: body.brigade.schedulePdfUrl,
          })
          .returning();

        // 2. Utworzenie zadań
        const newTasks = await tx
          .insert(tasks)
          .values(
            body.tasks.map((task) => ({
              brigadeId: newBrigade.id,
              startTime: task.startTime,
              endTime: task.endTime,
              shiftType: task.shiftType,
            })),
          )
          .returning();

        // 3. Utworzenie zmian
        const changesToInsert = body.changes.map((change) => ({
            brigadeId: newBrigade.id,
            changeType: change.changeType,
            changeStop: change.changeStopId,
            changeDirection: change.changeDirectionId ?? null,
        }));

        const newChanges = await tx
            .insert(brigadeChanges)
            .values(changesToInsert)
            .returning();

        return {
          brigade: newBrigade,
          tasks: newTasks,
          changes: newChanges,
        };
      });

      return reply.code(201).send(result);
    } catch (error) {
      if (error instanceof Error) {
        if (error.message === 'LINE_NOT_FOUND') {
          return reply.code(404).send({
            message: 'Nie znaleziono linii.',
          });
        }

        if (error.message === 'STOP_VARIANT_NOT_FOUND') {
          return reply.code(404).send({
            message: 'Nie znaleziono wariantu przystanku.',
          });
        }

        if (error.message === 'STOP_NOT_FOUND') {
          return reply.code(404).send({
            message: 'Nie znaleziono przystanku.',
          });
        }
      }

      throw error;
    }
  });
};

export default brigadesRoutes;