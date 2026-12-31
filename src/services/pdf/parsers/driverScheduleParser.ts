
import type { PdfPage } from '../extractText.js';
import type { PdfTextRow } from '../groupTextByRows.js';

const WEEKDAYS = [
    'Pon',
    'Wto',
    'Śro',
    'Czw',
    'Pią',
    'Sob',
    'Nie',
];

type ShiftType = 'a' | 'b' | 'c' | 'n' | null;

interface ScheduleEntry {
    entryType: 'day_off' | 'reserve' | 'regular' | 'unknown';
    line: string | null;
    brigadeNumber: number | null;
    shiftType: ShiftType;
    startTime: string | null;
    endTime: string | null;
    duration: string | null;
    notes: string[];
    rawText: string;    
    y: number;
}

interface ScheduleDay {
    day: number;
    weekday: string;
    isVacation: boolean;
    entries: ScheduleEntry[];
}

interface DriverSchedule {
    driverNumber: number | null;
    month: string | null;
    year: number | null;
    days: ScheduleDay[];
}

const TIME_REGEX = /^\d{1,2}\.\d{2}$/;

/**
 * Zamienia np. 4.25 na 04:25.
 */
function normalizeTime(value: string): string | null {
    if (!TIME_REGEX.test(value)) {
        return null;
    }

    const [hours, minutes] = value.split('.').map(Number);

    if (minutes > 59) {
        return null;
    }

    return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
}

interface ParsedLine {
    entryType: 'day_off' | 'reserve' | 'regular' | 'unknown';
    line: string | null;
    brigadeNumber: number | null;
    shiftType: ShiftType;
}

function normalizeShiftType(value: string): ShiftType {
    const normalized = value.toLowerCase();

    if (
        normalized === 'a' ||
        normalized === 'b' ||
        normalized === 'c' ||
        normalized === 'n'
    ) {
        return normalized;
    }

    return null;
}

function parseLine(value: string | null): ParsedLine {
    const normalized = value?.trim() ?? '';

    // Dzień wolny
    if (normalized.toLowerCase() === 'w') {
        return {
            entryType: 'day_off',
            line: null,
            brigadeNumber: null,
            shiftType: null,
        };
    }

    // Rezerwa: r-a, r-b, r-d1, r-d2
    const reserveMatch = normalized.match(/^r-([a-z])([1-9]\d*)?$/i);

    if (reserveMatch) {
        const suffix = reserveMatch[2];

        let shiftType = reserveMatch[1].toLowerCase();

        if (suffix === '1') {
            shiftType = 'a';
        } else if (suffix === '2') {
            shiftType = 'b';
        }

        return {
            entryType: 'reserve',
            line: null,
            brigadeNumber: null,
            shiftType: normalizeShiftType(shiftType),
        };
    }

    // Zwykła linia:
    // 29.4-b, ZT5.6-a, 22.2-d1, 22.2-d2
    const regularMatch = normalized.match(
            /^([A-Za-zĄĆĘŁŃÓŚŹŻąćęłńóśźż0-9]+)\.(\d+)-(a|b|d1|d2)$/i
    );

    if (regularMatch) {
        const shiftCode = regularMatch[3].toLowerCase();

        let shiftType: string;

        if (shiftCode === 'd1') {
            shiftType = 'a';
        } else if (shiftCode === 'd2') {
            shiftType = 'b';
        } else {
            shiftType = shiftCode;
        }

        return {
            entryType: 'regular',
            line: regularMatch[1],
            brigadeNumber: Number(regularMatch[2]),
            shiftType: normalizeShiftType(shiftType),
        };
    }

    return {
        entryType: 'unknown',
        line: normalized || null,
        brigadeNumber: null,
        shiftType: null,
    };
}

/**
 * Rozdziela pojedynczy wiersz na dane wpisu.
 */
function parseScheduleEntry(
    rawText: string,
    y: number,
    isDayRow = false,
): ScheduleEntry {
    const tokens = rawText.trim().split(/\s+/);

    if (
        /^\d{1,2}$/.test(tokens[0] ?? '') &&
        WEEKDAYS.includes(tokens[1] ?? '')
    ) {
        tokens.splice(0, 2);
    }

    // U oznacza urlop i nie jest oznaczeniem linii.
    if (isDayRow && tokens[0]?.toUpperCase() === 'U') {
        tokens.shift();
    }

    // Znajdujemy pozycje wartości wyglądających jak godziny.
    const timeIndexes = tokens
        .map((token, index) =>
            TIME_REGEX.test(token) ? index : -1
        )
        .filter((index) => index !== -1);

    const firstTimeIndex = timeIndexes[0] ?? -1;

    // Wszystko przed pierwszą godziną zawiera oznaczenie
    // linii oraz ewentualne uwagi.
    const beforeTimes =
        firstTimeIndex >= 0
            ? tokens.slice(0, firstTimeIndex)
            : tokens;

    const line = beforeTimes[0] ?? null;

    const parsedLine = parseLine(line);

    // Uwagi zachowujemy osobno.
    // Wyrażenia w nawiasach, np. "(za 1)", pozostają razem.
    const notes: string[] = [];
    const noteTokens = beforeTimes.slice(1);

    for (let i = 0; i < noteTokens.length; i++) {
        const token = noteTokens[i];

        if (token.startsWith('(') && !token.includes(')')) {
            const phrase = [token];

            while (
                i + 1 < noteTokens.length &&
                !noteTokens[i].includes(')')
            ) {
                i++;
                phrase.push(noteTokens[i]);
            }

            notes.push(phrase.join(' '));
        } else {
            notes.push(token);
        }
    }

    // Pierwsze trzy wartości czasowe:
    // rozpoczęcie, zakończenie, czas trwania.
    const firstThreeTimes = timeIndexes
        .slice(0, 3)
        .map((index) => normalizeTime(tokens[index]))
        .filter((value): value is string => value !== null);

        return {
            ...parsedLine,
            startTime: firstThreeTimes[0] ?? null,
            endTime: firstThreeTimes[1] ?? null,
            duration: firstThreeTimes[2] ?? null,
            notes,
            rawText,
            y,
        };
}

export function parseDriverSchedule(
    pages: PdfPage[],
    fullText: string,
): DriverSchedule {
    const driverMatch = fullText.match(/nr służbowy:\s*(\d+)/i);

    const monthMatch = fullText.match(
        /miesiąc:\s*([a-ząćęłńóśźż]+)\s+(\d{4})/i
    );

    const result: DriverSchedule = {
        driverNumber: driverMatch ? Number(driverMatch[1]) : null,
        month: monthMatch ? monthMatch[1] : null,
        year: monthMatch ? Number(monthMatch[2]) : null,
        days: [],
    };

    let currentDay: ScheduleDay | null = null;

    for (const page of pages) {
        const rows: PdfTextRow[] = [];

        const sortedItems = [...page.items].sort((a, b) => {
            if (Math.abs(a.y - b.y) > 3) {
                return b.y - a.y;
            }

            return a.x - b.x;
        });

        for (const item of sortedItems) {
            let row = rows.find(
                (existing) => Math.abs(existing.y - item.y) <= 3
            );

            if (!row) {
                row = {
                    y: item.y,
                    items: [],
                    text: '',
                };

                rows.push(row);
            }

            row.items.push(item);
        }

        rows.sort((a, b) => b.y - a.y);

        for (const row of rows) {
            const items = row.items
                .filter((item) => item.text.trim() !== '')
                .sort((a, b) => a.x - b.x);

            if (items.length === 0) {
                continue;
            }

            const firstItem = items[0];
            const secondItem = items[1];

            const dayMatch = firstItem.text.trim().match(/^\d{1,2}$/);
            const weekday = secondItem?.text.trim();

            const isDayRow =
                firstItem.x < 60 &&
                dayMatch !== null &&
                WEEKDAYS.includes(weekday ?? '');

            const rawText = items
                .map((item) => item.text.trim())
                .filter(Boolean)
                .join(' ');

                if (isDayRow) {
                    const tokens = rawText.trim().split(/\s+/);

                    currentDay = {
                        day: Number(dayMatch[0]),
                        weekday: weekday!,
                        isVacation: tokens[2]?.toUpperCase() === 'U',
                        entries: [],
                    };

                    result.days.push(currentDay);
                }

            if (currentDay) {
                currentDay.entries.push(
                    parseScheduleEntry(rawText, row.y, isDayRow)
                );
            }
        }
    }

    return result;
}
