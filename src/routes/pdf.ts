import type { FastifyPluginAsync } from 'fastify';
import { eq, asc, and, inArray } from 'drizzle-orm';

import { db } from '../db/index.js';
import {
    months,
    days,
    users,
    lines,
    brigades,
    tasks,
    brigadeChanges,
    driverDays,
    driverDaysOff,
    driverReserves,
    taskDays,
    unrecognizedTasks,
    changeDays,
} from '../db/schema.js';

import { extractText } from '../services/pdf/extractText.js';
import { parseDriverSchedule } from '../services/pdf/parsers/driverScheduleParser.js';

type DriverDayStatus =
    | 'regular'
    | 'regular_with_error'
    | 'reserve'
    | 'day_off'
    | 'error';

type UnrecognizedTaskError =
    | 'line_not_found'
    | 'brigade_not_found'
    | 'dubled_brigade'
    | 'task_not_found'
    | 'invalid_times';

function getDriverDayStatus(day: {
    isVacation: boolean;
    entries: {
        entryType: 'day_off' | 'reserve' | 'regular' | 'unknown';
    }[];
}): DriverDayStatus {
    if (day.isVacation) return 'day_off';

    if (day.entries[0]?.entryType === 'day_off') {
        return 'day_off';
    }

    // Regular ma pierwszeństwo przed reserve.
    if (day.entries.some((entry) => entry.entryType === 'regular')) {
        return 'regular_with_error';
    }

    if (day.entries.some((entry) => entry.entryType === 'reserve')) {
        return 'reserve';
    }

    return 'error';
}

function normalizeTime(time: string): string {
    return time.slice(0, 5);
}

function timeToMinutes(time: string): number {
    const normalized = normalizeTime(time);
    const [hours, minutes] = normalized.split(':').map(Number);

    return hours * 60 + minutes;
}

function isTaskTimeMatching(
    dbStartTime: string,
    dbEndTime: string,
    parserStartTime: string,
    parserEndTime: string,
    allowTimeDifferences: boolean,
): boolean {
    const dbStart = timeToMinutes(dbStartTime);
    const dbEnd = timeToMinutes(dbEndTime);

    const parserStart = timeToMinutes(parserStartTime);
    const parserEnd = timeToMinutes(parserEndTime);

    const startDifference = parserStart - dbStart;
    const endDifference = dbEnd - parserEnd;

    const startMatches =
        startDifference === 0 ||
        (allowTimeDifferences && startDifference === 5 || startDifference === 10);

    const endMatches =
        endDifference === 0 ||
        (allowTimeDifferences &&
            (endDifference === 10 || endDifference === 15));

    return startMatches && endMatches;
}

const pdfRoutes: FastifyPluginAsync = async (app) => {
    app.post('/upload', async (request, reply) => {
        try {
            const file = await request.file();

            if (!file) {
                return reply.code(400).send({
                    error: 'Nie przesłano pliku.',
                });
            }

            if (file.mimetype !== 'application/pdf') {
                return reply.code(400).send({
                    error: 'Przesłany plik nie jest plikiem PDF.',
                });
            }

            const buffer = await file.toBuffer();

            // Odczyt i parsowanie PDF.
            const result = await extractText(buffer);
            const parsedSchedule = parseDriverSchedule(
                result.pages,
                result.fullText,
            );

            if (parsedSchedule.driverNumber === null) {
                return reply.code(400).send({
                    error: 'Nie udało się odczytać numeru kierowcy.',
                    parsedSchedule,
                });
            }

            const monthNumbers: Record<string, number> = {
                styczeń: 1,
                stycznia: 1,
                luty: 2,
                lutego: 2,
                marzec: 3,
                marca: 3,
                kwiecień: 4,
                kwietnia: 4,
                maj: 5,
                maja: 5,
                czerwiec: 6,
                czerwca: 6,
                lipiec: 7,
                lipca: 7,
                sierpień: 8,
                sierpnia: 8,
                wrzesień: 9,
                września: 9,
                październik: 10,
                października: 10,
                listopad: 11,
                listopada: 11,
                grudzień: 12,
                grudnia: 12,
            };

            const monthName = parsedSchedule.month
                ?.trim()
                .toLocaleLowerCase('pl-PL');

            const month = monthName
                ? monthNumbers[monthName]
                : undefined;

            const year = parsedSchedule.year;

            if (!month || year === null) {
                return reply.code(400).send({
                    error: 'Nie udało się rozpoznać miesiąca lub roku w grafiku.',
                    parsedSchedule,
                });
            }

            const [calendarMonth] = await db
                .select()
                .from(months)
                .where(
                    and(
                        eq(months.monthNumber, month),
                        eq(months.year, year),
                    ),
                )
                .limit(1);

            if (!calendarMonth) {
                return reply.code(404).send({
                    error: 'Brak miesiąca w bazie danych.',
                    parsedSchedule,
                });
            }

            const calendarDays = await db
                .select()
                .from(days)
                .where(eq(days.monthId, calendarMonth.id))
                .orderBy(asc(days.day));

            const expectedDays = new Date(year, month, 0).getDate();

            if (
                calendarDays.length !== expectedDays ||
                calendarDays.some((day, index) => day.day !== index + 1)
            ) {
                return reply.code(404).send({
                    error: 'Brak dni w bazie danych.',
                    parsedSchedule,
                    expectedDays,
                    foundDays: calendarDays.length,
                });
            }

            const [driver] = await db
                .select()
                .from(users)
                .where(eq(users.number, parsedSchedule.driverNumber))
                .limit(1);

            if (!driver) {
                return reply.code(404).send({
                    error: 'Nie znaleziono kierowcy w bazie danych.',
                    parsedSchedule,
                });
            }

            const calendarDayByNumber = new Map(
                calendarDays.map((calendarDay) => [
                    calendarDay.day,
                    calendarDay,
                ]),
            );

            const parsedDayByNumber = new Map(
                parsedSchedule.days.map((scheduleDay) => [
                    scheduleDay.day,
                    scheduleDay,
                ]),
            );

            // Dni, które rzeczywiście występują w odczytanym PDF.
            // Nie tworzymy driver_day dla dnia, którego parser nie odczytał.
            const scheduleCalendarDays = calendarDays.filter((calendarDay) =>
                parsedDayByNumber.has(calendarDay.day),
            );

            const importResult = await db.transaction(async (tx) => {
                const calendarDayIds = calendarDays.map((day) => day.id);

                // 1. Pobranie istniejących dni kierowcy dla tego miesiąca.
                const existingDriverDays = calendarDayIds.length
                    ? await tx
                          .select()
                          .from(driverDays)
                          .where(
                              and(
                                  eq(driverDays.userId, driver.id),
                                  inArray(driverDays.dayId, calendarDayIds),
                              ),
                          )
                    : [];

                const existingDriverDayByCalendarDayId = new Map(
                    existingDriverDays.map((driverDay) => [
                        driverDay.dayId,
                        driverDay,
                    ]),
                );

                // 2. Pobranie błędów istniejących dni kierowcy.
                const existingUnrecognizedTasks = existingDriverDays.length
                    ? await tx
                          .select()
                          .from(unrecognizedTasks)
                          .where(
                              inArray(
                                  unrecognizedTasks.driverDayId,
                                  existingDriverDays.map((day) => day.id),
                              ),
                          )
                    : [];

                const unrecognizedByDriverDayId = new Map<
                    number,
                    typeof existingUnrecognizedTasks
                >();

                for (const task of existingUnrecognizedTasks) {
                    const current =
                        unrecognizedByDriverDayId.get(task.driverDayId) ?? [];
                    current.push(task);
                    unrecognizedByDriverDayId.set(task.driverDayId, current);
                }

                // 3. Podział na nowe dni, dni do ponownej próby i dni pomijane.
                const daysToImport = [];
                const daysToRetry: {
                    calendarDay: (typeof calendarDays)[number];
                    driverDay: (typeof existingDriverDays)[number];
                    errors: typeof existingUnrecognizedTasks;
                }[] = [];
                const daysToSkip: number[] = [];

                for (const calendarDay of scheduleCalendarDays) {
                    const existingDriverDay =
                        existingDriverDayByCalendarDayId.get(calendarDay.id);

                    if (!existingDriverDay) {
                        daysToImport.push(calendarDay);
                        continue;
                    }

                    // Ręcznie zmodyfikowany dzień jest zawsze chroniony.
                    if (existingDriverDay.isModified) {
                        daysToSkip.push(calendarDay.day);
                        continue;
                    }

                    const errors =
                        unrecognizedByDriverDayId.get(existingDriverDay.id) ??
                        [];

                    if (errors.length > 0) {
                        daysToRetry.push({
                            calendarDay,
                            driverDay: existingDriverDay,
                            errors,
                        });
                    } else {
                        daysToSkip.push(calendarDay.day);
                    }
                }

                // 4. Utworzenie driver_days tylko dla brakujących dni.
                const newDriverDayValues = daysToImport.map((calendarDay) => {
                    const scheduleDay = parsedDayByNumber.get(calendarDay.day)!;

                    return {
                        dayId: calendarDay.id,
                        userId: driver.id,
                        status: getDriverDayStatus(scheduleDay),
                        source: 'monthly_schedule' as const,
                        isModified: false,
                    };
                });

                const insertedDriverDays = newDriverDayValues.length
                    ? await tx
                          .insert(driverDays)
                          .values(newDriverDayValues)
                          .returning()
                    : [];

                // Mapa zawiera prawdziwe ID zarówno nowych, jak i istniejących dni.
                const driverDayIdByCalendarDayId = new Map<number, number>();

                for (const existing of existingDriverDays) {
                    driverDayIdByCalendarDayId.set(
                        existing.dayId,
                        existing.id,
                    );
                }

                for (const inserted of insertedDriverDays) {
                    driverDayIdByCalendarDayId.set(
                        inserted.dayId,
                        inserted.id,
                    );
                }

                // 5. Dane zależne od driver_days tworzymy tylko dla nowych dni.
                const driverDaysOffValues = [];
                const driverReservesValues = [];

                for (const calendarDay of daysToImport) {
                    const scheduleDay = parsedDayByNumber.get(calendarDay.day)!;
                    const driverDayId =
                        driverDayIdByCalendarDayId.get(calendarDay.id);

                    if (driverDayId === undefined) continue;

                    if (
                        scheduleDay.isVacation ||
                        scheduleDay.entries.some(
                            (entry) => entry.entryType === 'day_off',
                        )
                    ) {
                        driverDaysOffValues.push({
                            driverDayId,
                            type: scheduleDay.isVacation
                                ? ('vacation' as const)
                                : ('day_off' as const),
                        });
                    }

                    // W tabeli driver_reserves jest jeden rekord na driver_day.
                    // Zapisujemy pierwszy poprawny wpis rezerwy z danego dnia.
                    if (!scheduleDay.isVacation) {
                        const reserveEntry = scheduleDay.entries.find(
                            (entry) =>
                                entry.entryType === 'reserve' &&
                                entry.startTime !== null &&
                                entry.endTime !== null,
                        );

                        if (
                            reserveEntry?.startTime &&
                            reserveEntry.endTime
                        ) {
                            driverReservesValues.push({
                                driverDayId,
                                startTime: reserveEntry.startTime,
                                endTime: reserveEntry.endTime,
                                shiftType: reserveEntry.shiftType,
                            });
                        }
                    }
                }

                const insertedDriverDaysOff = driverDaysOffValues.length
                    ? await tx
                          .insert(driverDaysOff)
                          .values(driverDaysOffValues)
                          .onConflictDoNothing()
                          .returning({ id: driverDaysOff.id })
                    : [];

                const insertedDriverReserves = driverReservesValues.length
                    ? await tx
                          .insert(driverReserves)
                          .values(driverReservesValues)
                          .onConflictDoNothing()
                          .returning({ id: driverReserves.id })
                    : [];

                // 6. Przygotowanie wpisów do rozpoznania.
                // Nowe dni: wszystkie regularne wpisy.
                // Dni ponawiane: wyłącznie wpisy odpowiadające istniejącym błędom.
                const processItems: {
                    calendarDay: (typeof calendarDays)[number];
                    driverDayId: number;
                    entry: NonNullable<
                        ReturnType<typeof parsedDayByNumber.get>
                    >['entries'][number];
                    existingUnrecognizedTaskId?: number;
                }[] = [];

                for (const calendarDay of daysToImport) {
                    const scheduleDay = parsedDayByNumber.get(calendarDay.day)!;
                    const driverDayId =
                        driverDayIdByCalendarDayId.get(calendarDay.id);

                    if (driverDayId === undefined || scheduleDay.isVacation) {
                        continue;
                    }

                    for (const entry of scheduleDay.entries) {
                        if (entry.entryType !== 'regular') continue;

                        processItems.push({
                            calendarDay,
                            driverDayId,
                            entry,
                        });
                    }
                }

                for (const retryDay of daysToRetry) {
                    const scheduleDay = parsedDayByNumber.get(
                        retryDay.calendarDay.day,
                    );

                    if (!scheduleDay || scheduleDay.isVacation) continue;

                    // Kolejka zapobiega wielokrotnemu wykorzystaniu jednego wpisu,
                    // gdy w grafiku powtarza się identyczny tekst zadania.
                    const entriesByRawText = new Map<
                        string,
                        typeof scheduleDay.entries
                    >();

                    for (const entry of scheduleDay.entries) {
                        if (entry.entryType !== 'regular') continue;

                        const queue = entriesByRawText.get(entry.rawText) ?? [];
                        queue.push(entry);
                        entriesByRawText.set(entry.rawText, queue);
                    }

                    for (const error of retryDay.errors) {
                        const queue = entriesByRawText.get(error.task);
                        const entry = queue?.shift();

                        // Jeśli wpisu nie ma już w aktualnym PDF, pozostawiamy
                        // istniejący błąd bez zmian.
                        if (!entry) continue;

                        processItems.push({
                            calendarDay: retryDay.calendarDay,
                            driverDayId: retryDay.driverDay.id,
                            entry,
                            existingUnrecognizedTaskId: error.id,
                        });
                    }
                }

                const getAllowedBrigadeDayTypes = (
                    dayType: typeof brigades.$inferSelect.dayType,
                ): (typeof brigades.$inferSelect.dayType)[] => {
                    switch (dayType) {
                        case 'saturday':
                            return ['saturday', 'weekend', 'weekend_and_holiday'];

                        case 'sunday':
                            return ['sunday', 'weekend', 'weekend_and_holiday'];

                        case 'holiday':
                            return ['weekend_and_holiday', 'holiday'];

                        default:
                            return [dayType];
                    }
                };

                // 7. Pobranie linii, brygad, zadań i zmian potrzebnych
                // do rozpoznania wpisów z nowych dni oraz ponawianych błędów.
                const lineNames = [
                    ...new Set(
                        processItems
                            .map((item) => item.entry.line)
                            .filter((line): line is string => line !== null),
                    ),
                ];

                const dbLines = lineNames.length
                    ? await tx
                          .select()
                          .from(lines)
                          .where(inArray(lines.name, lineNames))
                    : [];

                const brigadeDayTypes = new Set<
                    typeof brigades.$inferSelect.dayType
                >();

                for (const item of processItems) {
                    for (const dayType of getAllowedBrigadeDayTypes(
                        item.calendarDay.dayType,
                    )) {
                        brigadeDayTypes.add(dayType);
                    }
                }

                const lineIds = dbLines.map((line) => line.id);

                const dbBrigades =
                    lineIds.length && brigadeDayTypes.size
                        ? await tx
                              .select()
                              .from(brigades)
                              .where(
                                  and(
                                      inArray(brigades.lineId, lineIds),
                                      inArray(brigades.dayType, [
                                          ...brigadeDayTypes,
                                      ]),
                                  ),
                              )
                        : [];

                const brigadeIds = dbBrigades.map((brigade) => brigade.id);

                const dbTasks = brigadeIds.length
                    ? await tx
                          .select()
                          .from(tasks)
                          .where(inArray(tasks.brigadeId, brigadeIds))
                    : [];

                const dbBrigadeChanges = brigadeIds.length
                    ? await tx
                          .select()
                          .from(brigadeChanges)
                          .where(inArray(brigadeChanges.brigadeId, brigadeIds))
                    : [];

                // Liczba regularnych zadań w każdym dniu.
                // Ta sama informacja jest używana przy nowym imporcie
                // i ponownym rozpoznawaniu istniejących unrecognizedTasks.
                const regularEntriesCountByDay = new Map(
                    parsedSchedule.days.map((day) => [
                        day.day,
                        day.entries.filter(
                            (entry) => entry.entryType === 'regular',
                        ).length,
                    ]),
                );

                // 8. Rozpoznanie zadań i przygotowanie zapisów.
                const taskDayValues = [];
                const newUnrecognizedTaskValues = [];
                const changeDayValues = [];
                let repairedErrors = 0;
                let updatedErrors = 0;

                for (const item of processItems) {
                    const { calendarDay, driverDayId, entry } = item;

                    let errorType: UnrecognizedTaskError | null = null;
                    let matchedTask:
                        | (typeof dbTasks)[number]
                        | undefined;

                    const matchedLine = dbLines.find(
                        (line) => line.name === entry.line,
                    );

                    if (!matchedLine) {
                        errorType = 'line_not_found';
                    }

                    if (!errorType && matchedLine) {
                        if (entry.brigadeNumber === null) {
                            errorType = 'brigade_not_found';
                        } else {
                            const allowedDayTypes = getAllowedBrigadeDayTypes(
                                calendarDay.dayType,
                            );

                            const matchingBrigades = dbBrigades.filter(
                                (brigade) =>
                                    brigade.lineId === matchedLine.id &&
                                    brigade.number === entry.brigadeNumber &&
                                    allowedDayTypes.includes(brigade.dayType),
                            );

                            if (matchingBrigades.length === 0) {
                                errorType = 'brigade_not_found';
                            } else if (matchingBrigades.length > 1) {
                                errorType = 'dubled_brigade';
                            } else {
                                const matchedBrigade = matchingBrigades[0];

                                const matchingTasks = dbTasks.filter(
                                    (task) =>
                                        task.brigadeId === matchedBrigade.id &&
                                        task.shiftType === entry.shiftType,
                                );

                                if (matchingTasks.length === 0) {
                                    errorType = 'task_not_found';
                                } else {
                                    const regularEntriesCount =
                                        regularEntriesCountByDay.get(calendarDay.day) ?? 0;

                                    const allowTimeDifferences =
                                        regularEntriesCount > 1;

                                    const matchingTasksByTime = matchingTasks.filter(
                                        (task) =>
                                            entry.startTime !== null &&
                                            entry.endTime !== null &&
                                            isTaskTimeMatching(
                                                task.startTime,
                                                task.endTime,
                                                entry.startTime,
                                                entry.endTime,
                                                allowTimeDifferences,
                                            ),
                                    );

                                    if (matchingTasksByTime.length === 1) {
                                        matchedTask = matchingTasksByTime[0];
                                    } else {
                                        errorType = 'invalid_times';
                                    }
                                }
                            }
                        }
                    }

                    if (matchedTask && !errorType) {
                        taskDayValues.push({
                            dayId: calendarDay.id,
                            driverDayId,
                            taskId: matchedTask.id,
                            vehicleId: null,
                        });

                        // Po poprawnym rozpoznaniu usuwamy konkretny błąd,
                        // który właśnie ponownie przetworzyliśmy.
                        if (item.existingUnrecognizedTaskId !== undefined) {
                            const deletedErrors = await tx
                                .delete(unrecognizedTasks)
                                .where(
                                    eq(
                                        unrecognizedTasks.id,
                                        item.existingUnrecognizedTaskId,
                                    ),
                                )
                                .returning({ id: unrecognizedTasks.id });

                            repairedErrors += deletedErrors.length;
                        }

                        // Przygotowanie change_days dla rozpoznanego zadania.
                        if (matchedTask.shiftType !== 'n') {
                            const requiredChanges: {
                                changeType: 'a/b' | 'b/c';
                                type: 'leaving' | 'taking';
                            }[] = [];

                            if (matchedTask.shiftType === 'a') {
                                requiredChanges.push({
                                    changeType: 'a/b',
                                    type: 'leaving',
                                });
                            }

                            if (matchedTask.shiftType === 'b') {
                                requiredChanges.push(
                                    {
                                        changeType: 'a/b',
                                        type: 'taking',
                                    },
                                    {
                                        changeType: 'b/c',
                                        type: 'leaving',
                                    },
                                );
                            }

                            if (matchedTask.shiftType === 'c') {
                                requiredChanges.push({
                                    changeType: 'b/c',
                                    type: 'taking',
                                });
                            }

                            for (const required of requiredChanges) {
                                const matchingChanges =
                                    dbBrigadeChanges.filter(
                                        (change) =>
                                            change.brigadeId ===
                                                matchedTask!.brigadeId &&
                                            change.changeType ===
                                                required.changeType,
                                    );

                                for (const change of matchingChanges) {
                                    changeDayValues.push({
                                        dayId: calendarDay.id,
                                        changeId: change.id,
                                        driverId: driver.id,
                                        type: required.type,
                                        source: 'monthly_schedule' as const,
                                        isModified: false,
                                    });
                                }
                            }
                        }
                    } else {
                        const finalErrorType =
                            errorType ?? 'task_not_found';

                        if (
                            item.existingUnrecognizedTaskId !== undefined
                        ) {
                            const updatedErrorRows = await tx
                                .update(unrecognizedTasks)
                                .set({ errorType: finalErrorType })
                                .where(
                                    eq(
                                        unrecognizedTasks.id,
                                        item.existingUnrecognizedTaskId,
                                    ),
                                )
                                .returning({ id: unrecognizedTasks.id });

                            updatedErrors += updatedErrorRows.length;
                        } else {
                            newUnrecognizedTaskValues.push({
                                driverDayId,
                                dayId: calendarDay.id,
                                task: entry.rawText,
                                errorType: finalErrorType,
                                source: 'monthly_schedule' as const,
                                vehicleId: null,
                            });
                        }

                    }
                }

                // 9. Zapis zadań. Konflikt oznacza, że takie przypisanie
                // już istnieje, więc nie tworzymy duplikatu.
                const insertedTaskDays = taskDayValues.length
                    ? await tx
                          .insert(taskDays)
                          .values(taskDayValues)
                          .onConflictDoNothing()
                          .returning({ id: taskDays.id })
                    : [];

                const insertedUnrecognizedTasks =
                    newUnrecognizedTaskValues.length
                        ? await tx
                              .insert(unrecognizedTasks)
                              .values(newUnrecognizedTaskValues)
                              .returning({ id: unrecognizedTasks.id })
                        : [];

                // Unikalność change_days(day_id, change_id, type)
                // zabezpiecza przed ponownym dodaniem tych samych zmian.
                const insertedChangeDays = changeDayValues.length
                    ? await tx
                          .insert(changeDays)
                          .values(changeDayValues)
                          .onConflictDoNothing()
                          .returning({ id: changeDays.id })
                    : [];

                // Liczymy rzeczywiste błędy pozostałe po imporcie,
                // także te, których tekstu nie udało się dopasować do PDF.
                const affectedDriverDayIds = [
                    ...new Set([
                        ...existingDriverDays.map((day) => day.id),
                        ...insertedDriverDays.map((day) => day.id),
                    ]),
                ];

                const remainingUnrecognizedTasks = affectedDriverDayIds.length
                    ? await tx
                          .select({ id: unrecognizedTasks.id })
                          .from(unrecognizedTasks)
                          .where(
                              inArray(
                                  unrecognizedTasks.driverDayId,
                                  affectedDriverDayIds,
                              ),
                          )
                    : [];

                // Pełna lista nierozpoznanych zadań kierowcy w tym miesiącu,
                // już po wykonaniu wszystkich zapisów i napraw.
                const monthUnrecognizedTasks = await tx
                    .select({
                        id: unrecognizedTasks.id,
                        day: days.day,
                        task: unrecognizedTasks.task,
                        errorType: unrecognizedTasks.errorType,
                        source: unrecognizedTasks.source,
                        vehicleId: unrecognizedTasks.vehicleId,
                        driverDayId: unrecognizedTasks.driverDayId,
                        dayId: unrecognizedTasks.dayId,
                    })
                    .from(unrecognizedTasks)
                    .innerJoin(
                        driverDays,
                        eq(unrecognizedTasks.driverDayId, driverDays.id),
                    )
                    .innerJoin(days, eq(unrecognizedTasks.dayId, days.id))
                    .where(
                        and(
                            eq(driverDays.userId, driver.id),
                            eq(days.monthId, calendarMonth.id),
                        ),
                    )
                    .orderBy(asc(days.day), asc(unrecognizedTasks.id));

                return {
                    importedDays: insertedDriverDays.length,
                    retriedDays: daysToRetry.length,
                    skippedDays: daysToSkip.length,
                    repairedErrors,
                    updatedErrors,
                    remainingErrors: remainingUnrecognizedTasks.length,
                    createdTaskDays: insertedTaskDays.length,
                    newUnrecognizedTasks: insertedUnrecognizedTasks.length,
                    createdChangeDays: insertedChangeDays.length,
                    createdDriverDaysOff: insertedDriverDaysOff.length,
                    createdDriverReserves: insertedDriverReserves.length,
                    skippedDayNumbers: daysToSkip,
                    unrecognizedTasks: monthUnrecognizedTasks,
                };
            });

            return reply.send({
                status: 'ok',
                filename: file.filename,
                driverNumber: parsedSchedule.driverNumber,
                month,
                year,
                result: importResult,
                parsedSchedule,
            });
        } catch (error) {
            request.log.error(error);

            return reply.code(500).send({
                error: 'Nie udało się zaimportować grafiku PDF.',
                details:
                    error instanceof Error ? error.message : String(error),
            });
        }
    });
};

export default pdfRoutes;
