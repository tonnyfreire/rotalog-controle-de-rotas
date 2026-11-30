const WEEKDAY_SHORT = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
const WEEKDAY_LONG = [
  'Domingo',
  'Segunda-feira',
  'Terça-feira',
  'Quarta-feira',
  'Quinta-feira',
  'Sexta-feira',
  'Sábado',
];

export const MONTH_NAMES_PT = [
  'Janeiro',
  'Fevereiro',
  'Março',
  'Abril',
  'Maio',
  'Junho',
  'Julho',
  'Agosto',
  'Setembro',
  'Outubro',
  'Novembro',
  'Dezembro',
];

export function pad2(n: number): string {
  return n < 10 ? `0${n}` : String(n);
}

export function formatDateISO(year: number, monthIndex: number, day: number): string {
  return `${year}-${pad2(monthIndex + 1)}-${pad2(day)}`;
}

export function formatDateBR(dateISO: string): string {
  const [y, m, d] = dateISO.split('-');
  return `${d}/${m}/${y}`;
}

export function getMonthKey(year: number, monthIndex: number): string {
  return `${year}-${pad2(monthIndex + 1)}`;
}

export function getDaysCountInMonth(year: number, monthIndex: number): number {
  return new Date(year, monthIndex + 1, 0).getDate();
}

export function getWeekdayInfo(year: number, monthIndex: number, day: number) {
  const date = new Date(year, monthIndex, day);
  const idx = date.getDay();
  return {
    index: idx,
    short: WEEKDAY_SHORT[idx],
    long: WEEKDAY_LONG[idx],
    isSunday: idx === 0,
  };
}

export function formatBRL(value: number): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
}

export function formatBRLCompact(value: number): string {
  const hasCents = Math.round((value % 1) * 100) !== 0;
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    minimumFractionDigits: hasCents ? 2 : 0,
    maximumFractionDigits: 2,
  }).format(value);
}

/**
 * Computes Easter Sunday for a given year using the Anonymous Gregorian algorithm.
 */
function getEasterDate(year: number): Date {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31); // 3=March, 4=April
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(year, month - 1, day);
}

function addDays(date: Date, days: number): Date {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
  return d;
}

function dateToISO(d: Date): string {
  return formatDateISO(d.getFullYear(), d.getMonth(), d.getDate());
}

/**
 * Returns a Map of YYYY-MM-DD -> Brazilian National Holiday name for a given year.
 */
export function getBrazilianNationalHolidays(year: number): Map<string, string> {
  const map = new Map<string, string>();

  // Fixed national holidays
  map.set(`${year}-01-01`, 'Confraternização Universal');
  map.set(`${year}-04-21`, 'Tiradentes');
  map.set(`${year}-05-01`, 'Dia do Trabalho');
  map.set(`${year}-09-07`, 'Independência do Brasil');
  map.set(`${year}-10-12`, 'Nossa Sra. Aparecida');
  map.set(`${year}-11-02`, 'Finados');
  map.set(`${year}-11-15`, 'Proclamação da República');
  map.set(`${year}-11-20`, 'Consciência Negra');
  map.set(`${year}-12-25`, 'Natal');

  // Movable holidays based on Easter
  const easter = getEasterDate(year);
  map.set(dateToISO(addDays(easter, -47)), 'Carnaval (Terça)');
  map.set(dateToISO(addDays(easter, -2)), 'Sexta-feira Santa');
  map.set(dateToISO(addDays(easter, 60)), 'Corpus Christi');

  return map;
}
