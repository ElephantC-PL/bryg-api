
import { asc, eq } from 'drizzle-orm';
import { db } from '../db/index.js';
import {
    lines,
    brigades,
    tasks,
    brigadeChanges,
    taskAdditionalLines,
    stopVariants,
    stops,
} from '../db/schema.js';
import type { FastifyPluginAsync } from 'fastify';

interface CreateBrigadeBody {
    brigade: {
        number: number;
        lineId: number;
        dayType:
            | 'normal'
            | 'school_break'
            | 'weekend'
            | 'holiday'
            | 'weekend_and_holiday'
            | 'special'
            | 'sylwester';
        schedulePdfUrl: string | null;
    };
    tasks: Array<{
        startTime: string;
        endTime: string;
        shiftType: "a" | "b" | "c" | "n";
        additionalLines?: number[];
    }>;
    changes?: any[];
}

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

        const result = new Map();

        for (const row of rows) {
            if (!result.has(row.lineId)) {
                result.set(row.lineId, {
                    id: row.lineId,
                    name: row.lineName,
                    normal: [],
                    school_break: [],
                    weekend: [],
                    holiday: [],
                    weekend_and_holiday: [],
                    special: [],
                    sylwester: [],
                });
            }

            const line = result.get(row.lineId);

            const brigade = {
                id: row.brigadeId,
                number: row.brigadeNumber,
            };

            line[row.dayType].push(brigade);
        }

        return Array.from(result.values());
    });

 app.post('/', async (request, reply) => {
       const body = request.body as CreateBrigadeBody;

        // Podstawowa walidacja
        if (!body.brigade) {
            return reply.code(400).send({
                message: 'Dane brygady są wymagane.',
            });
        }

        if (
            !Array.isArray(body.tasks) ||
            body.tasks.length < 1 ||
            body.tasks.length > 3
        ) {
            return reply.code(400).send({
                message: 'Brygada musi mieć od 1 do 3 zadań.',
            });
        }

        // Zmiany są opcjonalne: od 0 do 2
        const changes = body.changes ?? [];

        if (!Array.isArray(changes) || changes.length > 2) {
            return reply.code(400).send({
                message: 'Brygada może mieć maksymalnie 2 zmiany.',
            });
        }

        // Walidacja dodatkowych linii każdego zadania
        for (const task of body.tasks) {
            const additionalLines = task.additionalLines ?? [];

            if (!Array.isArray(additionalLines)) {
                    return reply.code(400).send({
                        message: 'Dodatkowe linie muszą być przekazane jako tablica.',
                    });
                }

            if (
                additionalLines.some(
                    (lineId) => !Number.isInteger(lineId)
                )
            ) {
                return reply.code(400).send({
                    message: 'Identyfikatory dodatkowych linii muszą być liczbami całkowitymi.',
                });
            }

            if (new Set(additionalLines).size !== additionalLines.length) {
                return reply.code(400).send({
                    message: 'Nie można przypisać tej samej linii dwa razy do jednego zadania.',
                });
            }
        }

        try {
            const result = await db.transaction(async (tx) => {
                // Sprawdzenie istnienia głównej linii brygady
                const [existingLine] = await tx
                    .select({ id: lines.id })
                    .from(lines)
                    .where(eq(lines.id, body.brigade.lineId))
                    .limit(1);

                if (!existingLine) {
                    throw new Error('LINE_NOT_FOUND');
                }

                // Sprawdzenie istnienia dodatkowych linii
                for (const task of body.tasks) {
                    const additionalLines = task.additionalLines ?? [];

                    for (const lineId of additionalLines) {
                        const [existingAdditionalLine] = await tx
                            .select({ id: lines.id })
                            .from(lines)
                            .where(eq(lines.id, lineId))
                            .limit(1);

                        if (!existingAdditionalLine) {
                            throw new Error('ADDITIONAL_LINE_NOT_FOUND');
                        }
                    }
                }

                // Sprawdzenie przystanków użytych w zmianach
                for (const change of changes) {
                    const [existingStopVariant] = await tx
                        .select({ id: stopVariants.id })
                        .from(stopVariants)
                        .where(eq(stopVariants.id, change.changeStopId))
                        .limit(1);

                    if (!existingStopVariant) {
                        throw new Error('STOP_VARIANT_NOT_FOUND');
                    }

                    if (change.changeDirectionId != null) {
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

                // 2. Utworzenie zadań i ich dodatkowych linii
                const newTasks = [];

                for (const task of body.tasks) {
                    // Utworzenie pojedynczego zadania
                    const [newTask] = await tx
                        .insert(tasks)
                        .values({
                            brigadeId: newBrigade.id,
                            startTime: task.startTime,
                            endTime: task.endTime,
                            shiftType: task.shiftType,
                        })
                        .returning();

                    // Utworzenie dodatkowych linii dla zadania
                    const additionalLines = task.additionalLines ?? [];

                   let newAdditionalLines: (typeof taskAdditionalLines.$inferSelect)[] = [];

                    if (additionalLines.length > 0) {
                        newAdditionalLines = await tx
                            .insert(taskAdditionalLines)
                            .values(
                                additionalLines.map((lineId: number) => ({
                                    taskId: newTask.id,
                                    lineId,
                                }))
                            )
                            .returning();
                    }

                    newTasks.push({
                        ...newTask,
                        additionalLines: newAdditionalLines,
                    });
                }

                // 3. Utworzenie zmian (jeśli zostały podane)
                let newChanges: (typeof brigadeChanges.$inferSelect)[] = [];

                if (changes.length > 0) {
                    const changesToInsert = changes.map((change) => ({
                        brigadeId: newBrigade.id,
                        changeType: change.changeType,
                        changeStop: change.changeStopId,
                        changeDirection: change.changeDirectionId ?? null,
                    }));

                    newChanges = await tx
                        .insert(brigadeChanges)
                        .values(changesToInsert)
                        .returning();
                }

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
                        message: 'Nie znaleziono głównej linii brygady.',
                    });
                }

                if (error.message === 'ADDITIONAL_LINE_NOT_FOUND') {
                    return reply.code(404).send({
                        message: 'Nie znaleziono jednej z dodatkowych linii.',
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
