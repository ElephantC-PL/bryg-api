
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
    brigadeChanges
} from '../db/schema.js';

import { extractText } from '../services/pdf/extractText.js';
import { groupTextByRows } from '../services/pdf/groupTextByRows.js';
import { parseDriverSchedule } from '../services/pdf/parsers/driverScheduleParser.js';

type DriverDayStatus =
    | 'regular'
    | 'regular_with_error'
    | 'reserve'
    | 'day_off'
    | 'error';

function getDriverDayStatus(day: {
    isVacation: boolean;
    entries: {
        entryType: 'day_off' | 'reserve' | 'regular' | 'unknown';
    }[];
}): DriverDayStatus {
    // Urlop
    if (day.isVacation) {
        return 'day_off';
    }

    // Pierwszy wpis oznacza dzień wolny
    if (day.entries[0]?.entryType === 'day_off') {
        return 'day_off';
    }

    // Jeśli występuje regular, ma pierwszeństwo przed reserve
    if (day.entries.some((entry) => entry.entryType === 'regular')) {
        return 'regular_with_error';
    }

    // Rezerwa
    if (day.entries.some((entry) => entry.entryType === 'reserve')) {
        return 'reserve';
    }

    // Nie udało się rozpoznać rodzaju dnia
    return 'error';
}

function normalizeTime(time: string): string {
    return time.slice(0, 5);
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

            // Odczyt PDF
            const result = await extractText(buffer);

            // Parsowanie grafiku
            const parsedSchedule = parseDriverSchedule(
                result.pages,
                result.fullText,
            );

            // Sprawdzenie numeru kierowcy
            if (parsedSchedule.driverNumber === null) {
                return reply.code(400).send({
                    error: 'Nie udało się odczytać numeru kierowcy.',
                    parsedSchedule,
                });
            }

            // Mapa nazw miesięcy na numery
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

            // Wyszukanie miesiąca i roku w bazie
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
                    error: 'Brak dni w bazie danych',
                    parsedSchedule,
                });
            }

            // Pobranie dni danego miesiąca
            const calendarDays = await db
                .select()
                .from(days)
                .where(eq(days.monthId, calendarMonth.id))
                .orderBy(asc(days.day));

            // Sprawdzenie kompletności kalendarza
            const expectedDays = new Date(year, month, 0).getDate();

            if (
                calendarDays.length !== expectedDays ||
                calendarDays.some((day, index) => day.day !== index + 1)
            ) {
                return reply.code(404).send({
                    error: 'Brak dni w bazie danych',
                    parsedSchedule,
                    expectedDays,
                    foundDays: calendarDays.length,
                });
            }

            // Wyszukanie kierowcy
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

            // Przygotowanie danych driver_days
            const driverDays = calendarDays.map((calendarDay) => {
                const scheduleDay = parsedSchedule.days.find(
                    (day) => day.day === calendarDay.day,
                );

                const status = scheduleDay
                    ? getDriverDayStatus(scheduleDay)
                    : 'error';

                return {
                    dayId: calendarDay.id,
                    userId: driver.id,
                    status,
                    source: 'monthly_schedule' as const,
                    isModified: false,
                };
            });

            const driverDayIdByDayId = new Map(
                driverDays.map((driverDay, index) => [
                    driverDay.dayId,
                    -(index + 1),
                ])
            );
            
            // Przygotowanie danych driver_days_off
            const driverDaysOff = parsedSchedule.days
            .filter((scheduleDay) =>
                scheduleDay.isVacation ||
                scheduleDay.entries.some((entry) => entry.entryType === 'day_off')
            )
            .map((scheduleDay) => {
                const calendarDay = calendarDays.find(
                    (day) => day.day === scheduleDay.day
                );

                if (!calendarDay) return null;

                return {
                    dayId: calendarDay.id,
                    userId: driver.id,
                    type: scheduleDay.isVacation
                        ? 'vacation' as const
                        : 'day_off' as const,
                };
            })
            .filter((item) => item !== null);

            // Przygotowanie danych driver_reserves
            const driverReserves = parsedSchedule.days.flatMap((scheduleDay) => {
                if (scheduleDay.isVacation) return [];

                const calendarDay = calendarDays.find(
                    (day) => day.day === scheduleDay.day
                );

                if (!calendarDay) return [];

                return scheduleDay.entries
                    .filter(
                        (entry) =>
                            entry.entryType === 'reserve' &&
                            entry.startTime !== null &&
                            entry.endTime !== null
                    )
                    .map((entry) => ({
                        dayId: calendarDay.id,
                        userId: driver.id,
                        startTime: entry.startTime!,
                        endTime: entry.endTime!,
                        shiftType: entry.shiftType,
                    }));
            });

            // Pobieramy numery linii występujące we wpisach regularnych.
            const lineNames = [
                ...new Set(
                    parsedSchedule.days.flatMap((day) =>
                        day.entries
                            .filter((entry) => entry.entryType === 'regular')
                            .map((entry) => entry.line)
                            .filter((line): line is string => line !== null)
                    )
                ),
            ];

            // 1. Pobranie linii
            const dbLines = lineNames.length
                ? await db.select().from(lines).where(inArray(lines.name, lineNames))
                : [];

            // Pobieramy typy dni występujące w kalendarzu.
            // Dla holiday dodatkowo potrzebujemy weekend_and_holiday.
            const brigadeDayTypes = new Set<
                typeof brigades.$inferSelect.dayType
            >();

            for (const calendarDay of calendarDays) {
                brigadeDayTypes.add(calendarDay.dayType);

                if (calendarDay.dayType === 'holiday') {
                    brigadeDayTypes.add('weekend_and_holiday');
                }
            }

            // 2. Pobranie brygad
            const lineIds = dbLines.map((line) => line.id);

            const dbBrigades = lineIds.length
                ? await db.select().from(brigades).where(
                    and(
                        inArray(brigades.lineId, lineIds),
                        inArray(brigades.dayType, [...brigadeDayTypes])
                    )
                )
                : [];

            // 3. Pobranie zadań
            const brigadeIds = dbBrigades.map((brigade) => brigade.id);

            const dbTasks = brigadeIds.length
                ? await db.select().from(tasks).where(
                    inArray(tasks.brigadeId, brigadeIds)
                )
                : [];

            // Pobieramy zmiany dla brygad, które mają zadania w bazie.
            const dbBrigadeChanges = brigadeIds.length
                ? await db.select().from(brigadeChanges).where(
                    inArray(brigadeChanges.brigadeId, brigadeIds)
                )
                : [];

            const taskDays = [];
            const unrecognizedTasks = [];

            for (const scheduleDay of parsedSchedule.days) {
                if (scheduleDay.isVacation) continue;

                const calendarDay = calendarDays.find(
                    (day) => day.day === scheduleDay.day
                );

                if (!calendarDay) continue;

                const driverDayId = driverDayIdByDayId.get(calendarDay.id);

                if (driverDayId === undefined) continue;                

                // Rezerw i dni wolnych nie obsługujemy tutaj.
                const regularEntries = scheduleDay.entries.filter(
                    (entry) => entry.entryType === 'regular'
                );

                for (const entry of regularEntries) {
                    let errorType:
                        | 'line_not_found'
                        | 'brigade_not_found'
                        | 'dubled_brigade'
                        | 'task_not_found'
                        | 'invalid_times'
                        | null = null;

                    let matchedTask: typeof dbTasks[number] | undefined;

                    // 1. Sprawdzamy linię.
                    const matchedLine = dbLines.find(
                        (line) => line.name === entry.line
                    );

                    if (!matchedLine) {
                        errorType = 'line_not_found';
                    }

                    // 2. Sprawdzamy brygadę.
                    if (!errorType && matchedLine) {
                        if (entry.brigadeNumber === null) {
                            errorType = 'brigade_not_found';
                        } else {
                            const allowedDayTypes =
                                calendarDay.dayType === 'holiday'
                                    ? ['holiday', 'weekend_and_holiday']
                                    : [calendarDay.dayType];

                            const matchingBrigades = dbBrigades.filter(
                                (brigade) =>
                                    brigade.lineId === matchedLine.id &&
                                    brigade.number === entry.brigadeNumber &&
                                    allowedDayTypes.includes(brigade.dayType)
                            );

                            if (matchingBrigades.length === 0) {
                                errorType = 'brigade_not_found';
                            } else if (matchingBrigades.length > 1) {
                                errorType = 'dubled_brigade';
                            } else {
                                const matchedBrigade = matchingBrigades[0];

                                // 3. Sprawdzamy zadanie według shiftType.
                                const matchingTasks = dbTasks.filter(
                                    (task) =>
                                        task.brigadeId === matchedBrigade.id &&
                                        task.shiftType === entry.shiftType
                                );

                                if (matchingTasks.length === 0) {
                                    errorType = 'task_not_found';
                                } else {
                                    // 4. Sprawdzamy godziny.
                                    matchedTask = matchingTasks.find(
                                        (task) =>
                                            entry.startTime !== null &&
                                            entry.endTime !== null &&
                                            normalizeTime(task.startTime) ===
                                                normalizeTime(entry.startTime) &&
                                            normalizeTime(task.endTime) ===
                                                normalizeTime(entry.endTime)
                                    );

                                    if (!matchedTask) {
                                        errorType = 'invalid_times';
                                    }
                                }
                            }
                        }
                    }

                    // 5. Przygotowujemy wynik.
                    if (matchedTask && !errorType) {                   
                        taskDays.push({
                            dayId: calendarDay.id,
                            driverDayId,
                            taskId: matchedTask.id,
                            vehicleId: null,
                        });
                    } else {
                        unrecognizedTasks.push({
                            dayId: calendarDay.id,
                            driverDayId,
                            task: entry.rawText,
                            errorType: errorType ?? 'task_not_found',
                            source: 'monthly_schedule' as const,
                            vehicleId: null,
                        });
                    }
                }
            }

            const changeDays = [];

            for (const taskDay of taskDays) {
                // Odnajdujemy zadanie.
                const task = dbTasks.find(
                    (item) => item.id === taskDay.taskId
                );

                if (!task) continue;

                // Dla zmiany n nie szukamy żadnych zmian brygady.
                if (task.shiftType === 'n') continue;

                // Ustalamy, jakich zmian szukamy.
                const requiredChanges: {
                    changeType: 'a/b' | 'b/c';
                    type: 'leaving' | 'taking';
                }[] = [];

                if (task.shiftType === 'a') {
                    requiredChanges.push({
                        changeType: 'a/b',
                        type: 'leaving',
                    });
                }

                if (task.shiftType === 'b') {
                    requiredChanges.push(
                        {
                            changeType: 'a/b',
                            type: 'taking',
                        },
                        {
                            changeType: 'b/c',
                            type: 'leaving',
                        }
                    );
                }

                if (task.shiftType === 'c') {
                    requiredChanges.push({
                        changeType: 'b/c',
                        type: 'taking',
                    });
                }

                // Wyszukujemy zmiany przypisane do brygady zadania.
                for (const required of requiredChanges) {
                    const matchingChanges = dbBrigadeChanges.filter(
                        (change) =>
                            change.brigadeId === task.brigadeId &&
                            change.changeType === required.changeType
                    );

                    for (const change of matchingChanges) {
                        changeDays.push({
                            dayId: taskDay.dayId,
                            changeId: change.id,
                            driverId: driver.id,
                            type: required.type,
                            source: 'monthly_schedule' as const,
                            isModified: false,
                        });
                    }
                }
            }

            // Główny pakiet danych do importu
            const dataToImport = {
                driverDays,
                driverDaysOff,
                driverReserves,
                taskDays,
                unrecognizedTasks,
                changeDays,
            };

            // Grupowanie tekstu stron PDF
            const groupedPages = result.pages.map((page) => ({
                pageNumber: page.pageNumber,
                rows: groupTextByRows(page),
            }));

            return {
                status: 'ok',
                filename: file.filename,
                pageCount: result.pages.length,
                fullText: result.fullText,
                dataToImport,
                parsedSchedule,
                calendarDays,                
            };
        } catch (error) {
            request.log.error(error);

            return reply.code(500).send({
                error: 'Nie udało się odczytać pliku PDF.',
            });
        }
    });
};

export default pdfRoutes;
