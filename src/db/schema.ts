
import {
  pgTable,
  pgEnum,
  serial,
  integer,
  varchar,
  text,
  time,
  uniqueIndex,
  check,
} from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';

// Typ dnia
export const dayTypeEnum = pgEnum('day_type', [
  'normal',
  'school_break',
  'weekend',
  'holiday',
  'special',
]);

// Linie
export const lines = pgTable('lines', {
  id: serial('id').primaryKey(),
  name: varchar('name', { length: 100 }).notNull(),
  mapPdfUrl: text('map_pdf_url'),
});

// Brygady
export const brigades = pgTable('brigades', {
  id: serial('id').primaryKey(),
  lineId: integer('line_id')
    .notNull()
    .references(() => lines.id, { onDelete: 'cascade' }),
  schedulePdfUrl: text('schedule_pdf_url'),
  number: integer('number').notNull(),
  dayType: dayTypeEnum('day_type').notNull(),
});

// Zadania
export const tasks = pgTable('tasks', {
  id: serial('id').primaryKey(),
  brigadeId: integer('brigade_id')
    .notNull()
    .references(() => brigades.id, { onDelete: 'cascade' }),
  startTime: time('start_time').notNull(),
  endTime: time('end_time').notNull(),
  startStop: integer('start_stop')
    .notNull()
    .references(() => stopVariants.id, { onDelete: 'restrict' }),
  startDirection: integer('start_direction')
    .references(() => stops.id, { onDelete: 'restrict' }),
  endStop: integer('end_stop')
    .notNull()
    .references(() => stopVariants.id, { onDelete: 'restrict' }),
  endDirection: integer('end_direction')
    .references(() => stops.id, { onDelete: 'restrict' }),
});

// Przystanki
export const stops = pgTable('stops', {
  id: serial('id').primaryKey(),
  name: varchar('name', { length: 150 }).notNull(),
});

// Warianty przystanków
export const stopVariants = pgTable(
  'stop_variants',
  {
    id: serial('id').primaryKey(),
    stopId: integer('stop_id')
      .notNull()
      .references(() => stops.id, { onDelete: 'restrict' }),
    name: varchar('name', { length: 200 }).notNull(),
  },
  (table) => [
    uniqueIndex('stop_variants_stop_id_name_idx')
      .on(table.stopId, table.name),
  ]
);

// Kierowcy
export const drivers = pgTable('drivers', {
  id: serial('id').primaryKey(),
  number: integer('number').notNull(),
  firstName: varchar('first_name', { length: 100 }),
  lastName: varchar('last_name', { length: 100 }),
});

// Miesiące
export const months = pgTable(
  'months',
  {
    id: serial('id').primaryKey(),
    monthNumber: integer('month_number').notNull(),
    year: integer('year').notNull(),
  },
  (table) => [
    uniqueIndex('months_month_number_year_idx')
      .on(table.monthNumber, table.year),
    check(
      'months_month_number_check',
      sql`${table.monthNumber} BETWEEN 1 AND 12`
    ),
  ]
);

// Dni
export const days = pgTable(
  'days',
  {
    id: serial('id').primaryKey(),
    monthId: integer('month_id')
      .notNull()
      .references(() => months.id, { onDelete: 'cascade' }),
    day: integer('day').notNull(),
    dayOfWeek: integer('day_of_week').notNull(),
    dayType: dayTypeEnum('day_type').notNull(),
  },
  (table) => [
    uniqueIndex('days_month_id_day_idx')
      .on(table.monthId, table.day),
    check(
      'days_day_check',
      sql`${table.day} BETWEEN 1 AND 31`
    ),
    check(
      'days_day_of_week_check',
      sql`${table.dayOfWeek} BETWEEN 1 AND 7`
    ),
  ]
);
