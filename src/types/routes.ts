export type BonusMode = 'per_day' | 'per_route';

export interface RouteSettings {
  completeRouteValue: number; // Default 460
  incompleteRouteValue: number; // Default 430
  holidaySundayBonus: number; // Default 50
  bonusMode: BonusMode; // 'per_day' (+50 on day total if Sunday/Holiday) or 'per_route' (+50 per active route)
  driverName: string;
  truckPlate: string;
}

export interface DayEntry {
  dateISO: string; // YYYY-MM-DD
  route1: number; // 0, 430, 460 or custom
  route2: number; // 0, 430, 460 or custom
  extra: number; // optional extra route or adjustment
  isManualHoliday: boolean;
  holidayOverrideOff: boolean; // allows turning off auto-detected holiday if worked as normal day
  holidayLabel?: string;
  notes: string;
}

export interface FortnightControl {
  firstHalfPaid: boolean;
  firstHalfPaidDate?: string;
  firstHalfDeduction: number; // vales / adiantamentos / despesas
  secondHalfPaid: boolean;
  secondHalfPaidDate?: string;
  secondHalfDeduction: number;
}

export interface ComputedDay {
  dateISO: string;
  dayNumber: number;
  weekdayIndex: number; // 0 = Sunday, 6 = Saturday
  weekdayShort: string;
  weekdayLong: string;
  isSunday: boolean;
  isHoliday: boolean;
  holidayName: string | null;
  hasBonusEligibility: boolean;
  activeRoutesCount: number;
  routesSubtotal: number;
  bonusAmount: number;
  dayTotal: number;
  fortnight: 1 | 2;
  entry: DayEntry;
}

export interface FortnightSummary {
  fortnight: 1 | 2;
  label: string;
  rangeLabel: string;
  daysWorked: number;
  totalRoutes: number;
  completeRoutes: number;
  incompleteRoutes: number;
  customRoutes: number;
  bonusDaysCount: number;
  routesSubtotal: number;
  bonusTotal: number;
  grossTotal: number;
  deductions: number;
  netTotal: number;
  isPaid: boolean;
  paidDate?: string;
}

export interface MonthSummary {
  monthKey: string; // YYYY-MM
  year: number;
  month: number; // 0-11
  days: ComputedDay[];
  firstHalf: FortnightSummary;
  secondHalf: FortnightSummary;
  totalDaysWorked: number;
  totalRoutes: number;
  completeRoutes: number;
  incompleteRoutes: number;
  bonusDaysCount: number;
  routesSubtotal: number;
  bonusTotal: number;
  grossTotal: number;
  totalDeductions: number;
  netTotal: number;
  averagePerWorkedDay: number;
}

export type AppTab = 'daily' | 'fortnights' | 'sheets' | 'settings';
