
import type { FastifyPluginAsync } from 'fastify';
import { eq, asc, and } from 'drizzle-orm';

import { db } from '../db/index.js';
import { months, days, users } from '../db/schema.js';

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

            // Główny pakiet danych do importu
            const dataToImport = {
                driverDays,
                driverDaysOff,
                driverReserves,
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
