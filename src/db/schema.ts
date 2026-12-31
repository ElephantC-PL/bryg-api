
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
  unique,
} from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';

// Typ dnia
export const dayTypeEnum = pgEnum('day_type', [
  'normal',
  'school_break',
  'weekend',
  'holiday',
  'special',
  'weekend_and_holiday',
  'sylwester',
  'saturday',
  'sunday',
]);

// Typ zmiany
export const shiftTypeEnum = pgEnum('shift_type', [
  'a',
  'b',
  'c',
  'n',  
]);

// Typ zmiany
export const changeTypeEnum = pgEnum('change_type', [
  'a/b',
  'b/c',  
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
    'regular',
    'reserve',
    'day_off',
    'regular_with_error',
    'error'
]);

export const driverDaySourceEnum = pgEnum('driver_day_source', [
    'monthly_schedule',
    'daily_plan',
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

export const changeDriverTypeEnum = pgEnum('change_driver_type', [
    'leaving',
    'taking',
]);

export const unrecognizedTaskErrorEnum = pgEnum(
    'unrecognized_task_error',
    [
        'line_not_found',
        'brigade_not_found',
        'dubled_brigade',
        'task_not_found',
        'invalid_times',
    ]
);

// Linie
export const lines = pgTable('lines', {
    id: serial('id').primaryKey(),
    name: varchar('name', { length: 100 }).notNull(),
    type: lineTypeEnum('type').notNull(),
    mapPdfUrl: text('map_pdf_url'),  
  },
  (table) => [
    uniqueIndex('lines_name_idx').on(table.name),
  ]
);

// Brygady
export const brigades = pgTable('brigades', {
  id: serial('id').primaryKey(),

  number: integer('number').notNull(),

  lineId: integer('line_id')
    .notNull()
    .references(() => lines.id, { onDelete: 'cascade' }),

  dayType: dayTypeEnum('day_type').notNull(),

  schedulePdfUrl: text('schedule_pdf_url'),
}, 
(table) => [
  uniqueIndex('brigades_line_day_number_idx')
    .on(table.lineId, table.dayType, table.number),
]);

// Zadania w brygadach
export const tasks = pgTable('tasks', {
  id: serial('id').primaryKey(),

  brigadeId: integer('brigade_id')
    .notNull()
    .references(() => brigades.id, { onDelete: 'cascade' }),

  startTime: time('start_time').notNull(),

  endTime: time('end_time').notNull(),

  shiftType: shiftTypeEnum('shift_type').notNull(),
});

// dodatkowe linie w zadaniach
export const taskAdditionalLines = pgTable(
  'task_additional_lines',
  {
    id: serial('id').primaryKey(),

    taskId: integer('task_id')
      .notNull()
      .references(() => tasks.id, { onDelete: 'cascade' }),

    lineId: integer('line_id')
      .notNull()
      .references(() => lines.id, { onDelete: 'restrict' }),
  },
  (table) => [
    unique().on(table.taskId, table.lineId),
  ]
);


// Zmiany brygad
export const brigadeChanges = pgTable('brigade_changes', {
  id: serial('id').primaryKey(),

  brigadeId: integer('brigade_id')
    .notNull()
    .references(() => brigades.id, { onDelete: 'cascade' }),

  changeType: changeTypeEnum('change_type').notNull(),

  changeStop: integer('change_stop')
    .notNull()
    .references(() => stopVariants.id, { onDelete: 'restrict' }),

  changeDirection: integer('change_direction')
    .references(() => stops.id, { onDelete: 'restrict' }),
});

// Pojazdy
export const vehicles = pgTable('vehicles', {
  id: serial('id').primaryKey(),
  number: integer('number').notNull(),
  model: varchar('model', { length: 100 }),
  fuelType: fuelTypeEnum('fuel_type'),
  separateHeatingTank: boolean('separate_heating_tank'),
}, 
(table) => [
  uniqueIndex('vehicles_number_idx').on(table.number),
]);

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

export const driverDays = pgTable(
    'driver_days',
    {
        id: serial('id').primaryKey(),

        dayId: integer('day_id')
            .notNull()
            .references(() => days.id, { onDelete: 'cascade' }),

        userId: integer('user_id')
            .notNull()
            .references(() => users.id, { onDelete: 'cascade' }),

        status: driverDayStatusEnum('status').notNull(),

        source: driverDaySourceEnum('source').notNull(),

        isModified: boolean('is_modified')
            .notNull()
            .default(false),
    },
    (table) => [
        uniqueIndex('driver_days_day_id_user_id_idx')
            .on(table.dayId, table.userId),
    ]
);

// Zadania w konkretnym dniu
export const taskDays = pgTable(
    'task_days',
    {
        id: serial('id').primaryKey(),

        driverDayId: integer('driver_day_id')
            .notNull()
            .references(() => driverDays.id, { onDelete: 'cascade' }),

        dayId: integer('day_id')
            .notNull()
            .references(() => days.id, { onDelete: 'cascade' }),

        taskId: integer('task_id')
            .notNull()
            .references(() => tasks.id, { onDelete: 'restrict' }),

        vehicleId: integer('vehicle_id')
            .references(() => vehicles.id, { onDelete: 'set null' }),
    },
    (table) => [
        uniqueIndex('task_days_day_id_task_id_idx')
            .on(table.dayId, table.taskId),
    ]
);

export const unrecognizedTasks = pgTable(
    'unrecognized_tasks',
    {
        id: serial('id').primaryKey(),

        driverDayId: integer('driver_day_id')
            .notNull()
            .references(() => driverDays.id, { onDelete: 'cascade' }),

        dayId: integer('day_id')
            .notNull()
            .references(() => days.id, { onDelete: 'cascade' }),

        task: text('task').notNull(),

        errorType: unrecognizedTaskErrorEnum('error_type').notNull(),

        source: driverDaySourceEnum('source').notNull(),

        vehicleId: integer('vehicle_id')
            .references(() => vehicles.id, { onDelete: 'set null' }),
    }
);

// Zmiany kierowców w konkretnym dniu
export const changeDays = pgTable(
    'change_days',
    {
        id: serial('id').primaryKey(),

        dayId: integer('day_id')
            .notNull()
            .references(() => days.id, { onDelete: 'cascade' }),

        changeId: integer('change_id')
            .notNull()
            .references(() => brigadeChanges.id, { onDelete: 'restrict' }),

        driverId: integer('driver_id')
            .notNull()
            .references(() => users.id, { onDelete: 'restrict' }),

        type: changeDriverTypeEnum('type').notNull(),

        source: driverDaySourceEnum('source').notNull(),

        isModified: boolean('is_modified')
            .notNull()
            .default(false),
    },
    (table) => [
        uniqueIndex('change_days_day_id_change_id_type_idx')
            .on(table.dayId, table.changeId, table.type),
    ]
);

// Dni wolne kierowcy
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

// Rezerwy kierowców w konkretnym dniu
export const driverReserves = pgTable(
    'driver_reserves',
    {
        id: serial('id').primaryKey(),

        driverDayId: integer('driver_day_id')
            .notNull()
            .references(() => driverDays.id, { onDelete: 'cascade' }),

        startTime: time('start_time').notNull(),

        endTime: time('end_time').notNull(),

        shiftType: shiftTypeEnum('shift_type'),
    },
    (table) => [
        uniqueIndex('driver_reserves_driver_day_id_idx')
            .on(table.driverDayId),
    ]
);
