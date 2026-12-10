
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
  driverDayBrigades,
  driverReserves,
  driverDaysOff,
  brigadeDays,
  brigades,
  brigadeChanges,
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

  // 2. Pobranie kalendarza wybranego miesiąca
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

  const calendarDays = await db
    .select({
      id: days.id,
      day: days.day,
      dayOfWeek: days.dayOfWeek,
      dayType: days.dayType,
    })
    .from(days)
    .where(eq(days.monthId, month.id))
    .orderBy(days.day);

  if (calendarDays.length === 0) {
    return {
      user,
      month: monthNumber,
      year,
      days: [],
    };
  }

  const calendarDayIds = calendarDays.map((day) => day.id);

  // 3. Pobranie statusów kierowcy dla wszystkich dni miesiąca
  const assignments = await db
    .select({
      id: driverDays.id,
      dayId: driverDays.dayId,
      status: driverDays.status,
    })
    .from(driverDays)
    .where(
      and(
        eq(driverDays.userId, user.id),
        inArray(driverDays.dayId, calendarDayIds),
      ),
    );

  const assignmentIds = assignments.map((item) => item.id);

  const assignmentByDay = new Map(
    assignments.map((item) => [item.dayId, item]),
  );

  // 4. Pobranie rezerw
  const reserves = assignmentIds.length > 0
    ? await db
        .select({
          driverDayId: driverReserves.driverDayId,
          startTime: driverReserves.startTime,
          endTime: driverReserves.endTime,
        })
        .from(driverReserves)
        .where(inArray(driverReserves.driverDayId, assignmentIds))
    : [];

  const reserveByAssignment = new Map(
    reserves.map((reserve) => [reserve.driverDayId, reserve]),
  );

  // 5. Pobranie wolnego
  const daysOff = assignmentIds.length > 0
    ? await db
        .select({
          driverDayId: driverDaysOff.driverDayId,
          type: driverDaysOff.type,
        })
        .from(driverDaysOff)
        .where(inArray(driverDaysOff.driverDayId, assignmentIds))
    : [];

  const dayOffByAssignment = new Map(
    daysOff.map((dayOff) => [dayOff.driverDayId, dayOff]),
  );

  // 6. Pobranie brygad, zmian, linii, pojazdów i przystanków
  const brigadeAssignments = assignmentIds.length > 0
    ? await db
        .select({
          driverDayId: driverDayBrigades.driverDayId,
          shiftType: driverDayBrigades.shiftType,

          brigadeDayId: brigadeDays.id,
          brigadeNumber: brigades.number,
          brigadeDayType: brigades.dayType,
          brigadeShiftType: brigades.shiftType,
          startTime: brigades.startTime,
          endTime: brigades.endTime,

          lineId: lines.id,
          lineName: lines.name,
          lineType: lines.type,

          schedulePdfUrl: brigades.schedulePdfUrl,

          vehicleId: vehicles.id,
          vehicleNumber: vehicles.number,
          vehicleModel: vehicles.model,
          fuelType: vehicles.fuelType,
          separateHeatingTank: vehicles.separateHeatingTank,

          changeId: brigadeChanges.id,
          changeNumber: brigadeChanges.changeNumber,
          changeTime: brigadeChanges.changeTime,

          changeStopId: stopVariants.id,
          changeStopName: stopVariants.name,

          changeDirectionId: stops.id,
          changeDirectionName: stops.name,
        })
        .from(driverDayBrigades)
        .innerJoin(
          brigadeDays,
          eq(driverDayBrigades.brigadeDayId, brigadeDays.id),
        )
        .innerJoin(
          brigades,
          eq(brigadeDays.brigadeId, brigades.id),
        )
        .innerJoin(
          lines,
          eq(brigades.lineId, lines.id),
        )
        .leftJoin(
          vehicles,
          eq(brigadeDays.vehicleId, vehicles.id),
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
          eq(brigadeChanges.changeDirection, stops.id),
        )
        .where(inArray(driverDayBrigades.driverDayId, assignmentIds))
        .orderBy(asc(brigadeChanges.changeNumber))
    : [];

  // Grupowanie brygad według wpisu kierowcy i dnia brygady.
  // Dzięki temu dwie zmiany tej samej brygady nie powodują
  // zwrócenia tej brygady dwukrotnie.
  const brigadesByAssignment = new Map<
    number,
    Map<number, (typeof brigadeAssignments)[number][]>
  >();

  for (const brigade of brigadeAssignments) {
    let brigadesByDay = brigadesByAssignment.get(brigade.driverDayId);

    if (!brigadesByDay) {
      brigadesByDay = new Map();
      brigadesByAssignment.set(brigade.driverDayId, brigadesByDay);
    }

    const current = brigadesByDay.get(brigade.brigadeDayId) ?? [];

    current.push(brigade);
    brigadesByDay.set(brigade.brigadeDayId, current);
  }

  // 7. Składanie kompletnej odpowiedzi
  return {
    user,
    month: monthNumber,
    year,

    days: calendarDays.map((calendarDay) => {
      const assignment = assignmentByDay.get(calendarDay.id);

      const reserve = assignment
        ? reserveByAssignment.get(assignment.id)
        : undefined;

      const dayOff = assignment
        ? dayOffByAssignment.get(assignment.id)
        : undefined;

      const assignedBrigades = assignment
        ? [
            ...(brigadesByAssignment.get(assignment.id)?.values() ?? []),
          ]
        : [];

      return {
        day: calendarDay.day,
        dayOfWeek: calendarDay.dayOfWeek,

        // Typ dnia z enuma day_type
        dayType: calendarDay.dayType,

        status: assignment?.status ?? null,

        reserve: reserve
          ? {
              startTime: reserve.startTime,
              endTime: reserve.endTime,
            }
          : null,

        dayOffType: dayOff?.type ?? null,

        brigades: assignedBrigades.map((brigadeRows) => {
          const brigade = brigadeRows[0];

          return {
            brigadeDayId: brigade.brigadeDayId,
            brigadeNumber: brigade.brigadeNumber,
            shiftType: brigade.shiftType,

            line: {
              id: brigade.lineId,
              name: brigade.lineName,
              type: brigade.lineType,
            },

            schedulePdfUrl: brigade.schedulePdfUrl,

            startTime: brigade.startTime,
            endTime: brigade.endTime,

            // Jedna lub dwie zmiany brygady
            changes: brigadeRows
              .filter((change) => change.changeId !== null)
              .map((change) => ({
                id: change.changeId,
                number: change.changeNumber,
                time: change.changeTime,

                stop: change.changeStopId !== null
                  ? {
                      id: change.changeStopId,
                      name: change.changeStopName,
                    }
                  : null,

                direction: change.changeDirectionId !== null
                  ? {
                      id: change.changeDirectionId,
                      name: change.changeDirectionName,
                    }
                  : null,
              })),

            vehicle: brigade.vehicleId !== null
              ? {
                  id: brigade.vehicleId,
                  number: brigade.vehicleNumber,
                  model: brigade.vehicleModel,
                  fuelType: brigade.fuelType,
                  separateHeatingTank: brigade.separateHeatingTank,
                }
              : null,
          };
        }),
      };
    }),
  };
}
