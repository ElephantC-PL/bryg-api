
import {
  and,
  eq,
  inArray,
  asc,
} from 'drizzle-orm';

import { db } from '../db/index.js';

import {
  users,
  months,
  days,
  driverDays,
  driverDaysOff,
  driverReserves,
  taskDays,
  unrecognizedTasks,
  tasks,
  brigades,
  brigadeChanges,
  changeDays,
  lines,
  vehicles,
  stopVariants,
  stops,
} from '../db/schema.js';

export async function getUserSchedule(
  userNumber: number,
  monthNumber: number,
  year: number,
) {
  // 1. Pobranie kierowcy
  const [user] = await db
    .select({
      id: users.id,
      number: users.number,
      firstName: users.firstName,
      lastName: users.lastName,
      userType: users.userType,
    })
    .from(users)
    .where(eq(users.number, userNumber))
    .limit(1);

  if (!user) {
    return null;
  }

  // 2. Pobranie miesiąca
  const [month] = await db
    .select({
      id: months.id,
      monthNumber: months.monthNumber,
      year: months.year,
    })
    .from(months)
    .where(
      and(
        eq(months.monthNumber, monthNumber),
        eq(months.year, year),
      ),
    )
    .limit(1);

  if (!month) {
    return {
      user,
      month: monthNumber,
      year,
      days: [],
    };
  }

  // 3. Pobranie dni kalendarzowych
  const calendarDays = await db
    .select({
      id: days.id,
      day: days.day,
      dayOfWeek: days.dayOfWeek,
      dayType: days.dayType,
    })
    .from(days)
    .where(eq(days.monthId, month.id))
    .orderBy(asc(days.day));

  if (calendarDays.length === 0) {
    return {
      user,
      month: monthNumber,
      year,
      days: [],
    };
  }

  const dayIds = calendarDays.map((day) => day.id);

  // 4. Pobranie dni kierowcy
  const driverDayRows = await db
    .select({
      id: driverDays.id,
      dayId: driverDays.dayId,
      status: driverDays.status,
      isModified: driverDays.isModified,
    })
    .from(driverDays)
    .where(
      and(
        eq(driverDays.userId, user.id),
        inArray(driverDays.dayId, dayIds),
      ),
    );

  const driverDayByDayId = new Map(
    driverDayRows.map((item) => [item.dayId, item]),
  );

  const driverDayIds = driverDayRows.map((item) => item.id);

  // 5. Dane powiązane z dniami kierowcy
  // Wszystkie poniższe tabele korzystają z driverDayId.

  const daysOff = driverDayIds.length > 0
    ? await db
        .select({
          id: driverDaysOff.id,
          driverDayId: driverDaysOff.driverDayId,
          type: driverDaysOff.type,
        })
        .from(driverDaysOff)
        .where(inArray(driverDaysOff.driverDayId, driverDayIds))
    : [];

  const dayOffByDriverDayId = new Map(
    daysOff.map((item) => [item.driverDayId, item]),
  );

  const reserves = driverDayIds.length > 0
    ? await db
        .select({
          id: driverReserves.id,
          driverDayId: driverReserves.driverDayId,
          startTime: driverReserves.startTime,
          endTime: driverReserves.endTime,
          shiftType: driverReserves.shiftType,
        })
        .from(driverReserves)
        .where(inArray(driverReserves.driverDayId, driverDayIds))
    : [];

  const reserveByDriverDayId = new Map(
    reserves.map((item) => [item.driverDayId, item]),
  );

  // 6. Nierozpoznane zadania
  const unrecognizedRows = driverDayIds.length > 0
    ? await db
        .select({
          id: unrecognizedTasks.id,
          driverDayId: unrecognizedTasks.driverDayId,
          task: unrecognizedTasks.task,
          errorType: unrecognizedTasks.errorType,
          vehicleId: unrecognizedTasks.vehicleId,
        })
        .from(unrecognizedTasks)
        .where(
          inArray(unrecognizedTasks.driverDayId, driverDayIds),
        )
    : [];

  const unrecognizedByDriverDayId = new Map<
    number,
    (typeof unrecognizedRows)[number][]
  >();

  for (const item of unrecognizedRows) {
    const current =
      unrecognizedByDriverDayId.get(item.driverDayId) ?? [];

    current.push(item);

    unrecognizedByDriverDayId.set(item.driverDayId, current);
  }

  // 7. Zadania wraz z brygadą, linią, pojazdem i zmianami
  const taskRows = driverDayIds.length > 0
    ? await db
        .select({
          taskDayId: taskDays.id,
          dayId: taskDays.dayId,

          taskId: tasks.id,
          taskStartTime: tasks.startTime,
          taskEndTime: tasks.endTime,
          taskShiftType: tasks.shiftType,

          brigadeId: brigades.id,
          brigadeNumber: brigades.number,
          brigadeDayType: brigades.dayType,
          schedulePdfUrl: brigades.schedulePdfUrl,

          lineId: lines.id,
          lineName: lines.name,
          lineType: lines.type,
          lineMapPdfUrl: lines.mapPdfUrl,

          vehicleId: vehicles.id,
          vehicleNumber: vehicles.number,
          vehicleModel: vehicles.model,
          fuelType: vehicles.fuelType,
          separateHeatingTank: vehicles.separateHeatingTank,

          changeId: brigadeChanges.id,
          changeType: brigadeChanges.changeType,

          changeStopVariantId: stopVariants.id,
          changeStopVariantName: stopVariants.name,
          changeStopId: stops.id,
          changeStopName: stops.name,
        })
        .from(taskDays)
        .innerJoin(
          tasks,
          eq(taskDays.taskId, tasks.id),
        )
        .innerJoin(
          brigades,
          eq(tasks.brigadeId, brigades.id),
        )
        .innerJoin(
          lines,
          eq(brigades.lineId, lines.id),
        )
        .leftJoin(
          vehicles,
          eq(taskDays.vehicleId, vehicles.id),
        )
        .leftJoin(
          brigadeChanges,
          eq(brigades.id, brigadeChanges.brigadeId),
        )
        .leftJoin(
          stopVariants,
          eq(brigadeChanges.changeStop, stopVariants.id),
        )
        .leftJoin(
          stops,
          eq(stopVariants.stopId, stops.id),
        )
        .where(
          inArray(taskDays.driverDayId, driverDayIds),
        )
        .orderBy(
          asc(taskDays.dayId),
          asc(tasks.startTime),
        )
    : [];

  // Grupowanie zadań według dnia i task_day
  const tasksByDay = new Map<
    number,
    Map<number, (typeof taskRows)[number][]>
  >();

  for (const row of taskRows) {
    let tasksByTaskDay = tasksByDay.get(row.dayId);

    if (!tasksByTaskDay) {
      tasksByTaskDay = new Map();
      tasksByDay.set(row.dayId, tasksByTaskDay);
    }

    const currentRows =
      tasksByTaskDay.get(row.taskDayId) ?? [];

    currentRows.push(row);

    tasksByTaskDay.set(row.taskDayId, currentRows);
  }

  // 8. Zmiany przypisane do dni
  // Każdy rekord change_days reprezentuje jedną stronę zmiany:
  // leaving albo taking.
  //
  // Pobieramy obie strony, a nie tylko rekordy dotyczące
  // aktualnie pobieranego kierowcy.

  const changeRows = await db
    .select({
      dayId: changeDays.dayId,
      changeId: changeDays.changeId,
      type: changeDays.type,
      isModified: changeDays.isModified,

      driverId: users.id,
      driverNumber: users.number,
      driverFirstName: users.firstName,
      driverLastName: users.lastName,
    })
    .from(changeDays)
    .innerJoin(
      users,
      eq(changeDays.driverId, users.id),
    )
    .where(inArray(changeDays.dayId, dayIds));

  type ChangeDriver = {
    id: number;
    number: number;
    firstName: string | null;
    lastName: string | null;
    isModified: boolean;
  };

  type ChangeSides = {
    leavingDriver: ChangeDriver | null;
    takingDriver: ChangeDriver | null;
  };

  const changeByDayAndId = new Map<string, ChangeSides>();

  for (const row of changeRows) {
    const key = `${row.dayId}:${row.changeId}`;

    let change = changeByDayAndId.get(key);

    if (!change) {
      change = {
        leavingDriver: null,
        takingDriver: null,
      };

      changeByDayAndId.set(key, change);
    }

    const driver: ChangeDriver = {
      id: row.driverId,
      number: row.driverNumber,
      firstName: row.driverFirstName,
      lastName: row.driverLastName,
      isModified: row.isModified,
    };

    if (row.type === 'leaving') {
      change.leavingDriver = driver;
    } else if (row.type === 'taking') {
      change.takingDriver = driver;
    }
  }

  // 9. Składanie odpowiedzi
  return {
    user,
    month: monthNumber,
    year,

    days: calendarDays.map((calendarDay) => {
      const driverDay = driverDayByDayId.get(calendarDay.id);

      const dayOff = driverDay
        ? dayOffByDriverDayId.get(driverDay.id) ?? null
        : null;

      const reserve = driverDay
        ? reserveByDriverDayId.get(driverDay.id) ?? null
        : null;

      const dayUnrecognizedTasks = driverDay
        ? unrecognizedByDriverDayId.get(driverDay.id) ?? []
        : [];

      const dayTasks = [
        ...(tasksByDay.get(calendarDay.id)?.values() ?? []),
      ];

      return {
        id: calendarDay.id,
        day: calendarDay.day,
        dayOfWeek: calendarDay.dayOfWeek,
        dayType: calendarDay.dayType,

        driverDay: driverDay
          ? {
              id: driverDay.id,
              status: driverDay.status,
              isModified: driverDay.isModified,
            }
          : null,

        dayOff: dayOff
          ? {
              id: dayOff.id,
              type: dayOff.type,
            }
          : null,

        reserve: reserve
          ? {
              id: reserve.id,
              startTime: reserve.startTime,
              endTime: reserve.endTime,
              shiftType: reserve.shiftType,
            }
          : null,

        tasks: dayTasks.map((taskRowsForDay) => {
          const task = taskRowsForDay[0];

          // Jedna brygada może mieć kilka zmian.
          // Map usuwa ewentualne powtórzenia wynikające z JOIN.
          const uniqueChanges = new Map<
            number,
            (typeof taskRowsForDay)[number]
          >();

          for (const row of taskRowsForDay) {
            if (row.changeId !== null) {
              uniqueChanges.set(row.changeId, row);
            }
          }

          return {
            taskDayId: task.taskDayId,

            task: {
              id: task.taskId,
              startTime: task.taskStartTime,
              endTime: task.taskEndTime,
              shiftType: task.taskShiftType,
            },

            brigade: {
              id: task.brigadeId,
              number: task.brigadeNumber,
              dayType: task.brigadeDayType,
              schedulePdfUrl: task.schedulePdfUrl,
            },

            line: {
              id: task.lineId,
              name: task.lineName,
              type: task.lineType,
              mapPdfUrl: task.lineMapPdfUrl,
            },

            vehicle: task.vehicleId !== null
              ? {
                  id: task.vehicleId,
                  number: task.vehicleNumber,
                  model: task.vehicleModel,
                  fuelType: task.fuelType,
                  separateHeatingTank: task.separateHeatingTank,
                }
              : null,

            changes: [...uniqueChanges.values()].map((item) => {
              const changeSides = changeByDayAndId.get(
                `${calendarDay.id}:${item.changeId}`,
              );

              return {
                change: {
                  id: item.changeId,
                  type: item.changeType,

                  stopVariant: item.changeStopVariantId !== null
                    ? {
                        id: item.changeStopVariantId,
                        name: item.changeStopVariantName,
                      }
                    : null,

                  stop: item.changeStopId !== null
                    ? {
                        id: item.changeStopId,
                        name: item.changeStopName,
                      }
                    : null,
                },

                leavingDriver: changeSides?.leavingDriver ?? null,
                takingDriver: changeSides?.takingDriver ?? null,
              };
            }),
          };
        }),

        hasUnrecognizedTasks: dayUnrecognizedTasks.length > 0,

        unrecognizedTasks: dayUnrecognizedTasks.map((item) => ({
          id: item.id,
          task: item.task,
          errorType: item.errorType,
          vehicleId: item.vehicleId,
        })),
      };
    }),
  };
}
