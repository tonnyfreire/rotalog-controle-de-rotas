import {
  ComputedDay,
  DayEntry,
  FortnightControl,
  FortnightSummary,
  MonthSummary,
  RouteSettings,
} from '../types/routes';
import {
  formatDateISO,
  getBrazilianNationalHolidays,
  getDaysCountInMonth,
  getMonthKey,
  getWeekdayInfo,
} from './holidays';

export const DEFAULT_SETTINGS: RouteSettings = {
  completeRouteValue: 460,
  incompleteRouteValue: 430,
  holidaySundayBonus: 50,
  bonusMode: 'per_day',
  driverName: '',
  truckPlate: '',
};

export const DEFAULT_FORTNIGHT_CONTROL: FortnightControl = {
  firstHalfPaid: false,
  firstHalfDeduction: 0,
  secondHalfPaid: false,
  secondHalfDeduction: 0,
};

export function createEmptyDayEntry(dateISO: string): DayEntry {
  return {
    dateISO,
    route1: 0,
    route2: 0,
    extra: 0,
    isManualHoliday: false,
    holidayOverrideOff: false,
    notes: '',
  };
}

export function computeMonthSummary(
  year: number,
  monthIndex: number,
  entriesByDate: Record<string, DayEntry>,
  settings: RouteSettings,
  fortnightControl: FortnightControl
): MonthSummary {
  const daysCount = getDaysCountInMonth(year, monthIndex);
  const nationalHolidays = getBrazilianNationalHolidays(year);
  const days: ComputedDay[] = [];

  for (let d = 1; d <= daysCount; d++) {
    const dateISO = formatDateISO(year, monthIndex, d);
    const entry = entriesByDate[dateISO] ?? createEmptyDayEntry(dateISO);
    const weekday = getWeekdayInfo(year, monthIndex, d);
    const autoHolidayName = nationalHolidays.get(dateISO) ?? null;

    const isHoliday = entry.holidayOverrideOff
      ? false
      : entry.isManualHoliday || autoHolidayName !== null;

    const holidayName = entry.holidayOverrideOff
      ? null
      : entry.isManualHoliday
      ? entry.holidayLabel?.trim() || 'Feriado'
      : autoHolidayName;

    const activeRoutesCount =
      (entry.route1 > 0 ? 1 : 0) +
      (entry.route2 > 0 ? 1 : 0) +
      (entry.extra > 0 ? 1 : 0);

    const routesSubtotal = entry.route1 + entry.route2 + entry.extra;
    const hasBonusEligibility = weekday.isSunday || isHoliday;

    let bonusAmount = 0;
    if (hasBonusEligibility && routesSubtotal > 0) {
      if (settings.bonusMode === 'per_route') {
        const standardRoutes = (entry.route1 > 0 ? 1 : 0) + (entry.route2 > 0 ? 1 : 0);
        const countForBonus = standardRoutes > 0 ? standardRoutes : 1;
        bonusAmount = settings.holidaySundayBonus * countForBonus;
      } else {
        bonusAmount = settings.holidaySundayBonus;
      }
    }

    const dayTotal = routesSubtotal + bonusAmount;

    days.push({
      dateISO,
      dayNumber: d,
      weekdayIndex: weekday.index,
      weekdayShort: weekday.short,
      weekdayLong: weekday.long,
      isSunday: weekday.isSunday,
      isHoliday,
      holidayName,
      hasBonusEligibility,
      activeRoutesCount,
      routesSubtotal,
      bonusAmount,
      dayTotal,
      fortnight: d <= 15 ? 1 : 2,
      entry,
    });
  }

  const buildFortnight = (
    fortnight: 1 | 2,
    subset: ComputedDay[],
    isPaid: boolean,
    paidDate: string | undefined,
    deductions: number
  ): FortnightSummary => {
    let daysWorked = 0;
    let totalRoutes = 0;
    let completeRoutes = 0;
    let incompleteRoutes = 0;
    let customRoutes = 0;
    let bonusDaysCount = 0;
    let routesSubtotal = 0;
    let bonusTotal = 0;

    for (const day of subset) {
      if (day.routesSubtotal > 0) {
        daysWorked += 1;
      }
      if (day.bonusAmount > 0) {
        bonusDaysCount += 1;
      }

      const routeValues = [day.entry.route1, day.entry.route2];
      for (const val of routeValues) {
        if (val > 0) {
          totalRoutes += 1;
          if (val === settings.completeRouteValue) {
            completeRoutes += 1;
          } else if (val === settings.incompleteRouteValue) {
            incompleteRoutes += 1;
          } else {
            customRoutes += 1;
          }
        }
      }
      if (day.entry.extra > 0) {
        totalRoutes += 1;
        customRoutes += 1;
      }

      routesSubtotal += day.routesSubtotal;
      bonusTotal += day.bonusAmount;
    }

    const grossTotal = routesSubtotal + bonusTotal;
    const netTotal = grossTotal - deductions;

    return {
      fortnight,
      label: fortnight === 1 ? '1ª Quinzena' : '2ª Quinzena',
      rangeLabel: fortnight === 1 ? 'Dias 01 a 15' : `Dias 16 a ${daysCount}`,
      daysWorked,
      totalRoutes,
      completeRoutes,
      incompleteRoutes,
      customRoutes,
      bonusDaysCount,
      routesSubtotal,
      bonusTotal,
      grossTotal,
      deductions,
      netTotal,
      isPaid,
      paidDate,
    };
  };

  const firstHalfDays = days.filter((d) => d.fortnight === 1);
  const secondHalfDays = days.filter((d) => d.fortnight === 2);

  const firstHalf = buildFortnight(
    1,
    firstHalfDays,
    fortnightControl.firstHalfPaid,
    fortnightControl.firstHalfPaidDate,
    fortnightControl.firstHalfDeduction || 0
  );

  const secondHalf = buildFortnight(
    2,
    secondHalfDays,
    fortnightControl.secondHalfPaid,
    fortnightControl.secondHalfPaidDate,
    fortnightControl.secondHalfDeduction || 0
  );

  const totalDaysWorked = firstHalf.daysWorked + secondHalf.daysWorked;
  const grossTotal = firstHalf.grossTotal + secondHalf.grossTotal;
  const totalDeductions = firstHalf.deductions + secondHalf.deductions;

  return {
    monthKey: getMonthKey(year, monthIndex),
    year,
    month: monthIndex,
    days,
    firstHalf,
    secondHalf,
    totalDaysWorked,
    totalRoutes: firstHalf.totalRoutes + secondHalf.totalRoutes,
    completeRoutes: firstHalf.completeRoutes + secondHalf.completeRoutes,
    incompleteRoutes: firstHalf.incompleteRoutes + secondHalf.incompleteRoutes,
    bonusDaysCount: firstHalf.bonusDaysCount + secondHalf.bonusDaysCount,
    routesSubtotal: firstHalf.routesSubtotal + secondHalf.routesSubtotal,
    bonusTotal: firstHalf.bonusTotal + secondHalf.bonusTotal,
    grossTotal,
    totalDeductions,
    netTotal: grossTotal - totalDeductions,
    averagePerWorkedDay: totalDaysWorked > 0 ? grossTotal / totalDaysWorked : 0,
  };
}
