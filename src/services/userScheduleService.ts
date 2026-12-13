
import {
  and,
  eq,
  inArray,
  or,
  asc,
} from 'drizzle-orm';

import { alias } from 'drizzle-orm/pg-core';

import { db } from '../db/index.js';

import {
  users,
  months,
  days,
  driverDaysOff,
  driverReserves,
  taskDays,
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
  // 1. Pobranie kierowcy po numerze służbowym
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

  // 3. Wszystkie dni miesiąca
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

  // 4. Dni wolne kierowcy
  const daysOff = await db
    .select({
      id: driverDaysOff.id,
      dayId: driverDaysOff.dayId,
      type: driverDaysOff.type,
      isModified: driverDaysOff.isModified,
    })
    .from(driverDaysOff)
    .where(
      and(
        eq(driverDaysOff.userId, user.id),
        inArray(driverDaysOff.dayId, dayIds),
      ),
    );

  const dayOffByDay = new Map(
    daysOff.map((item) => [item.dayId, item]),
  );

  // 5. Rezerwy kierowcy
  const reserves = await db
    .select({
      id: driverReserves.id,
      dayId: driverReserves.dayId,
      startTime: driverReserves.startTime,
      endTime: driverReserves.endTime,
      shiftType: driverReserves.shiftType,
      isModified: driverReserves.isModified,
    })
    .from(driverReserves)
    .where(
      and(
        eq(driverReserves.userId, user.id),
        inArray(driverReserves.dayId, dayIds),
      ),
    );

  const reserveByDay = new Map(
    reserves.map((item) => [item.dayId, item]),
  );

  // 6. Zadania kierowcy wraz z brygadą, linią,
  // pojazdem i zmianami przypisanymi do brygady
  const taskRows = await db
    .select({
      taskDayId: taskDays.id,
      dayId: taskDays.dayId,
      taskDayIsModified: taskDays.isModified,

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
      and(
        eq(taskDays.driverId, user.id),
        inArray(taskDays.dayId, dayIds),
      ),
    )
    .orderBy(
      asc(taskDays.dayId),
      asc(tasks.startTime),
    );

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

    const currentRows = tasksByTaskDay.get(row.taskDayId) ?? [];

    currentRows.push(row);
    tasksByTaskDay.set(row.taskDayId, currentRows);
  }

  // 7. Zmiany przypisane do kierowcy
  const leavingDriver = alias(users, 'leaving_driver');
  const takingDriver = alias(users, 'taking_driver');

  const changeRows = await db
    .select({
      dayId: changeDays.dayId,
      changeId: changeDays.changeId,

      leavingDriverIsModified: changeDays.leavingDriverIsModified,
      takingDriverIsModified: changeDays.takingDriverIsModified,

      leavingDriver: {
        id: leavingDriver.id,
        number: leavingDriver.number,
        firstName: leavingDriver.firstName,
        lastName: leavingDriver.lastName,
      },

      takingDriver: {
        id: takingDriver.id,
        number: takingDriver.number,
        firstName: takingDriver.firstName,
        lastName: takingDriver.lastName,
      },
    })
    .from(changeDays)
    .leftJoin(
      leavingDriver,
      eq(changeDays.leavingDriverId, leavingDriver.id),
    )
    .leftJoin(
      takingDriver,
      eq(changeDays.takingDriverId, takingDriver.id),
    )
    .where(
      and(
        inArray(changeDays.dayId, dayIds),
        or(
          eq(changeDays.leavingDriverId, user.id),
          eq(changeDays.takingDriverId, user.id),
        ),
      ),
    );

  const changeByDayAndId = new Map(
    changeRows.map((item) => [
      `${item.dayId}:${item.changeId}`,
      item,
    ]),
  );

  // 8. Składanie odpowiedzi
  return {
    user,
    month: monthNumber,
    year,

    days: calendarDays.map((calendarDay) => {
      const dayTasks = [
        ...(tasksByDay.get(calendarDay.id)?.values() ?? []),
      ];

      return {
        id: calendarDay.id,
        day: calendarDay.day,
        dayOfWeek: calendarDay.dayOfWeek,
        dayType: calendarDay.dayType,

        // Dzień wolny
        dayOff: (() => {
          const item = dayOffByDay.get(calendarDay.id);

          return item
            ? {
                id: item.id,
                type: item.type,
                isModified: item.isModified,
              }
            : null;
        })(),

        // Rezerwa
        reserve: (() => {
          const item = reserveByDay.get(calendarDay.id);

          return item
            ? {
                id: item.id,
                startTime: item.startTime,
                endTime: item.endTime,
                shiftType: item.shiftType,
                isModified: item.isModified,
              }
            : null;
        })(),

        // Zadania
        tasks: dayTasks.map((taskRowsForDay) => {
          const task = taskRowsForDay[0];

          return {
            taskDayId: task.taskDayId,
            isModified: task.taskDayIsModified,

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

            // Zmiany
            changes: taskRowsForDay
              .filter((item) => item.changeId !== null)
              .map((item) => {
                const changeDay = changeByDayAndId.get(
                  `${calendarDay.id}:${item.changeId}`,
                );

                // Wybór kierowcy i jego flagi
                let driver: (typeof changeRows)[number]['takingDriver'] | null = null;
                let driverIsModified = false;

                if (changeDay) {
                  if (
                    item.changeType === 'a/b' &&
                    item.taskShiftType === 'a'
                  ) {
                    driver = changeDay.takingDriver;
                    driverIsModified = changeDay.takingDriverIsModified;
                  } else if (
                    item.changeType === 'a/b' &&
                    item.taskShiftType === 'b'
                  ) {
                    driver = changeDay.leavingDriver;
                    driverIsModified = changeDay.leavingDriverIsModified;
                  } else if (
                    item.changeType === 'b/c' &&
                    item.taskShiftType === 'b'
                  ) {
                    driver = changeDay.takingDriver;
                    driverIsModified = changeDay.takingDriverIsModified;
                  } else if (
                    item.changeType === 'b/c' &&
                    item.taskShiftType === 'c'
                  ) {
                    driver = changeDay.leavingDriver;
                    driverIsModified = changeDay.leavingDriverIsModified;
                  }
                }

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

                  driver: driver?.id
                    ? {
                        number: driver.number,
                        firstName: driver.firstName,
                        lastName: driver.lastName,
                        isModified: driverIsModified,
                      }
                    : null,
                };
              }),
          };
        }),
      };
    }),
  };
}
