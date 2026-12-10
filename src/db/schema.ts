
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
  boolean,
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

// Typ zmiany
export const shiftTypeEnum = pgEnum('shift_type', [
  'a',
  'b',
  'c',
  'n',
  'a/b',    
  'a/b/c',
]);

// Rodzaj paliwa
export const fuelTypeEnum = pgEnum('fuel_type', [
  'ON',
  'ON Super',
  'Electric',
  'CNG'
]);

// Typ użytkownika
export const userTypeEnum = pgEnum('user_type', [  
  'driver'
]);

export const driverDayStatusEnum = pgEnum('driver_day_status', [
  'brigade',
  'reserve',
  'day_off',
]);

export const dayOffTypeEnum = pgEnum('day_off_type', [
  'day_off',
  'vacation',
  'sick_leave',
]);

// Rodzaj linii
export const lineTypeEnum = pgEnum('line_type', [
  'tram',
  'city_bus',
  'suburban_bus',
  'express_bus',
  'night_bus',
  'special',
]);

// Linie
export const lines = pgTable('lines', {
  id: serial('id').primaryKey(),
  name: varchar('name', { length: 100 }).notNull(),
  type: lineTypeEnum('type').notNull(),
  mapPdfUrl: text('map_pdf_url'),
});

export const brigadeChanges = pgTable(
  'brigade_changes',
  {
    id: serial('id').primaryKey(),

    brigadeId: integer('brigade_id')
      .notNull()
      .references(() => brigades.id, { onDelete: 'cascade' }),

    changeNumber: integer('change_number').notNull(),

    changeTime: time('change_time').notNull(),

    changeStop: integer('change_stop')
      .notNull()
      .references(() => stopVariants.id, { onDelete: 'restrict' }),

    changeDirection: integer('change_direction')
      .references(() => stops.id, { onDelete: 'restrict' }),
  },
  (table) => [
    uniqueIndex('brigade_changes_brigade_id_change_number_idx')
      .on(table.brigadeId, table.changeNumber),

    check(
      'brigade_changes_change_number_check',
      sql`${table.changeNumber} BETWEEN 1 AND 2`
    ),
  ]
);

// Brygady
export const brigades = pgTable('brigades', {
  id: serial('id').primaryKey(),

  lineId: integer('line_id')
    .notNull()
    .references(() => lines.id, { onDelete: 'cascade' }),

  schedulePdfUrl: text('schedule_pdf_url'),
  number: integer('number').notNull(),
  dayType: dayTypeEnum('day_type').notNull(),
  shiftType: shiftTypeEnum('shift_type').notNull(),

  startTime: time('start_time').notNull(),
  endTime: time('end_time').notNull(),
});

// Pojazdy
export const vehicles = pgTable('vehicles', {
  id: serial('id').primaryKey(),
  number: integer('number').notNull(),
  model: varchar('model', { length: 100 }),
  fuelType: fuelTypeEnum('fuel_type'),
  separateHeatingTank: boolean('separate_heating_tank'),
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

// Użytkownicy
export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  number: integer('number').notNull(),
  firstName: varchar('first_name', { length: 100 }),
  lastName: varchar('last_name', { length: 100 }),
  userType: userTypeEnum('user_type').notNull(),
},
(table) => [
  uniqueIndex('users_number_idx')
    .on(table.number),
]);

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

// Brygada w konkretnym dniu
export const brigadeDays = pgTable(
  'brigade_days',
  {
    id: serial('id').primaryKey(),

    dayId: integer('day_id')
      .notNull()
      .references(() => days.id, { onDelete: 'cascade' }),

    brigadeId: integer('brigade_id')
      .notNull()
      .references(() => brigades.id, { onDelete: 'restrict' }),

    vehicleId: integer('vehicle_id')
      .references(() => vehicles.id, { onDelete: 'set null' }),
  },
  (table) => [
    uniqueIndex('brigade_days_day_id_brigade_id_idx')
      .on(table.dayId, table.brigadeId),
  ]
);

export const driverDays = pgTable(
  'driver_days',
  {
    id: serial('id').primaryKey(),

    dayId: integer('day_id')
      .notNull()
      .references(() => days.id, { onDelete: 'cascade' }),

    userId: integer('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'restrict' }),

    status: driverDayStatusEnum('status').notNull(),
  },
  (table) => [
    uniqueIndex('driver_days_day_id_user_id_idx')
      .on(table.dayId, table.userId),
  ]
);

export const driverDayBrigades = pgTable(
  'driver_day_brigades',
  {
    id: serial('id').primaryKey(),

    driverDayId: integer('driver_day_id')
      .notNull()
      .references(() => driverDays.id, { onDelete: 'cascade' }),

    brigadeDayId: integer('brigade_day_id')
      .notNull()
      .references(() => brigadeDays.id, { onDelete: 'cascade' }),

    shiftType: shiftTypeEnum('shift_type').notNull(),
  },
  (table) => [
    uniqueIndex('driver_day_brigades_driver_day_brigade_idx')
      .on(table.driverDayId, table.brigadeDayId),

    uniqueIndex('driver_day_brigades_brigade_shift_idx')
      .on(table.brigadeDayId, table.shiftType),
  ]
);

export const driverReserves = pgTable(
  'driver_reserves',
  {
    id: serial('id').primaryKey(),

    driverDayId: integer('driver_day_id')
      .notNull()
      .references(() => driverDays.id, { onDelete: 'cascade' }),

    startTime: time('start_time').notNull(),
    endTime: time('end_time').notNull(),
  },
  (table) => [
    uniqueIndex('driver_reserves_driver_day_id_idx')
      .on(table.driverDayId),
  ]
);

export const driverDaysOff = pgTable(
  'driver_days_off',
  {
    id: serial('id').primaryKey(),

    driverDayId: integer('driver_day_id')
      .notNull()
      .references(() => driverDays.id, { onDelete: 'cascade' }),

    type: dayOffTypeEnum('type').notNull(),
  },
  (table) => [
    uniqueIndex('driver_days_off_driver_day_id_idx')
      .on(table.driverDayId),
  ]
);
