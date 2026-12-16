/**
 * Ημερολόγιο 2027. Όλοι οι υπολογισμοί γίνονται σε UTC ώστε να μην επηρεάζονται
 * από ζώνη ώρας ή αλλαγή θερινής ώρας της συσκευής.
 */

export const PLANNER_YEAR = 2027;

export const MONTH_NAMES = [
  'Ιανουάριος',
  'Φεβρουάριος',
  'Μάρτιος',
  'Απρίλιος',
  'Μάιος',
  'Ιούνιος',
  'Ιούλιος',
  'Αύγουστος',
  'Σεπτέμβριος',
  'Οκτώβριος',
  'Νοέμβριος',
  'Δεκέμβριος',
] as const;

/** Γενική πτώση, για ημερομηνίες όπως «1 Ιανουαρίου». */
export const MONTH_NAMES_GENITIVE = [
  'Ιανουαρίου',
  'Φεβρουαρίου',
  'Μαρτίου',
  'Απριλίου',
  'Μαΐου',
  'Ιουνίου',
  'Ιουλίου',
  'Αυγούστου',
  'Σεπτεμβρίου',
  'Οκτωβρίου',
  'Νοεμβρίου',
  'Δεκεμβρίου',
] as const;

export const MONTH_NAMES_SHORT = [
  'Ιαν',
  'Φεβ',
  'Μαρ',
  'Απρ',
  'Μαΐ',
  'Ιουν',
  'Ιουλ',
  'Αυγ',
  'Σεπ',
  'Οκτ',
  'Νοε',
  'Δεκ',
] as const;

/** Η εβδομάδα ξεκινά από Δευτέρα. */
export const WEEKDAY_NAMES = [
  'Δευτέρα',
  'Τρίτη',
  'Τετάρτη',
  'Πέμπτη',
  'Παρασκευή',
  'Σάββατο',
  'Κυριακή',
] as const;

export const WEEKDAY_SHORT = ['Δευ', 'Τρί', 'Τετ', 'Πέμ', 'Παρ', 'Σάβ', 'Κυρ'] as const;

export function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

export function daysInMonth(year: number, monthIndex: number): number {
  return new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate();
}

/** 0 = Δευτέρα ... 6 = Κυριακή. */
export function weekdayMondayFirst(year: number, monthIndex: number, day: number): number {
  const sundayFirst = new Date(Date.UTC(year, monthIndex, day)).getUTCDay();
  return (sundayFirst + 6) % 7;
}

/** Κλειδί ημέρας της μορφής YYYY-MM-DD. */
export function dateKey(year: number, monthIndex: number, day: number): string {
  return `${year}-${String(monthIndex + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export function parseDateKey(
  key: string
): { year: number; monthIndex: number; day: number } | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(key);
  if (!match) return null;
  const year = Number(match[1]);
  const monthIndex = Number(match[2]) - 1;
  const day = Number(match[3]);
  if (monthIndex < 0 || monthIndex > 11 || day < 1 || day > daysInMonth(year, monthIndex))
    return null;
  return { year, monthIndex, day };
}

export function formatDateKey(key: string, withWeekday = false): string {
  const parsed = parseDateKey(key);
  if (!parsed) return key;
  const base = `${parsed.day} ${MONTH_NAMES_GENITIVE[parsed.monthIndex]} ${parsed.year}`;
  if (!withWeekday) return base;
  const weekday = WEEKDAY_NAMES[weekdayMondayFirst(parsed.year, parsed.monthIndex, parsed.day)];
  return `${weekday}, ${base}`;
}

export type CalendarCell = {
  key: string;
  day: number;
  monthIndex: number;
  inMonth: boolean;
  weekday: number;
};

/**
 * Πλέγμα μήνα με εβδομάδες Δευτέρα έως Κυριακή. Οι κενές θέσεις στην αρχή και στο
 * τέλος γεμίζουν με ημέρες του προηγούμενου ή του επόμενου μήνα (inMonth = false).
 */
export function monthGrid(year: number, monthIndex: number): CalendarCell[][] {
  const first = weekdayMondayFirst(year, monthIndex, 1);
  const total = daysInMonth(year, monthIndex);
  const cellCount = Math.ceil((first + total) / 7) * 7;
  const weeks: CalendarCell[][] = [];
  for (let i = 0; i < cellCount; i += 1) {
    const date = new Date(Date.UTC(year, monthIndex, 1 - first + i));
    const cell: CalendarCell = {
      key: dateKey(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()),
      day: date.getUTCDate(),
      monthIndex: date.getUTCMonth(),
      inMonth: date.getUTCMonth() === monthIndex && date.getUTCFullYear() === year,
      weekday: i % 7,
    };
    if (i % 7 === 0) weeks.push([]);
    weeks[weeks.length - 1].push(cell);
  }
  return weeks;
}

function addDays(key: string, days: number): string {
  const parsed = parseDateKey(key);
  if (!parsed) return key;
  const date = new Date(Date.UTC(parsed.year, parsed.monthIndex, parsed.day + days));
  return dateKey(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
}

/** Ορθόδοξο Πάσχα (αλγόριθμος Meeus, Ιουλιανό ημερολόγιο + 13 ημέρες για 1900 έως 2099). */
export function orthodoxEaster(year: number): string {
  const a = year % 4;
  const b = year % 7;
  const c = year % 19;
  const d = (19 * c + 15) % 30;
  const e = (2 * a + 4 * b - d + 34) % 7;
  const month = Math.floor((d + e + 114) / 31);
  const day = ((d + e + 114) % 31) + 1;
  const julian = dateKey(year, month - 1, day);
  return addDays(julian, 13);
}

export type PlannerWeek = {
  /** 1 έως 53, μετρώντας εβδομάδες Δευτέρα έως Κυριακή που αγγίζουν το έτος. */
  index: number;
  start: string;
  end: string;
  days: string[];
};

/** Όλες οι εβδομάδες (Δευτέρα έως Κυριακή) που περιέχουν τουλάχιστον μία ημέρα του έτους. */
export function yearWeeks(year: number): PlannerWeek[] {
  const firstWeekday = weekdayMondayFirst(year, 0, 1);
  let start = addDays(dateKey(year, 0, 1), -firstWeekday);
  const weeks: PlannerWeek[] = [];
  let index = 1;
  while (parseDateKey(start)!.year <= year) {
    const days = Array.from({ length: 7 }, (_, i) => addDays(start, i));
    weeks.push({ index, start: days[0], end: days[6], days });
    start = addDays(start, 7);
    index += 1;
  }
  return weeks;
}

export function weekOf(key: string, year = PLANNER_YEAR): PlannerWeek | undefined {
  return yearWeeks(year).find((week) => week.days.includes(key));
}

/** Σημερινή ημερομηνία σε τοπική ώρα της συσκευής. */
export function todayKey(now = new Date()): string {
  return dateKey(now.getFullYear(), now.getMonth(), now.getDate());
}

/** Η σημερινή ημέρα αν είναι μέσα στο 2027, αλλιώς η πιο κοντινή άκρη του έτους. */
export function clampToPlannerYear(key: string): string {
  if (key < `${PLANNER_YEAR}-01-01`) return `${PLANNER_YEAR}-01-01`;
  if (key > `${PLANNER_YEAR}-12-31`) return `${PLANNER_YEAR}-12-31`;
  return key;
}

export function yearDays(year: number): string[] {
  const days: string[] = [];
  for (let m = 0; m < 12; m += 1) {
    for (let d = 1; d <= daysInMonth(year, m); d += 1) days.push(dateKey(year, m, d));
  }
  return days;
}

export type FixedDate = {
  date: string;
  title: string;
  kind: 'holiday' | 'school' | 'observance';
};

/**
 * Γνωστές σταθερές αργίες και κινητές εορτές που προκύπτουν από το Πάσχα.
 * Δεν περιέχει ημερομηνίες εξετάσεων: αυτές τις συμπληρώνει ο χρήστης.
 */
export function greekDates(year: number): FixedDate[] {
  const easter = orthodoxEaster(year);
  const list: FixedDate[] = [
    { date: dateKey(year, 0, 1), title: 'Πρωτοχρονιά', kind: 'holiday' },
    { date: dateKey(year, 0, 6), title: 'Θεοφάνεια', kind: 'holiday' },
    { date: dateKey(year, 0, 30), title: 'Τριών Ιεραρχών (σχολική εορτή)', kind: 'school' },
    { date: addDays(easter, -48), title: 'Καθαρά Δευτέρα', kind: 'holiday' },
    { date: dateKey(year, 2, 25), title: 'Εθνική εορτή 25ης Μαρτίου', kind: 'holiday' },
    { date: addDays(easter, -2), title: 'Μεγάλη Παρασκευή', kind: 'holiday' },
    { date: addDays(easter, -1), title: 'Μεγάλο Σάββατο', kind: 'observance' },
    { date: easter, title: 'Κυριακή του Πάσχα', kind: 'holiday' },
    { date: addDays(easter, 1), title: 'Δευτέρα του Πάσχα', kind: 'holiday' },
    { date: dateKey(year, 4, 1), title: 'Πρωτομαγιά', kind: 'holiday' },
    { date: addDays(easter, 50), title: 'Αγίου Πνεύματος', kind: 'holiday' },
    { date: dateKey(year, 7, 15), title: 'Κοίμηση της Θεοτόκου', kind: 'holiday' },
    { date: dateKey(year, 9, 28), title: 'Εθνική εορτή 28ης Οκτωβρίου', kind: 'holiday' },
    { date: dateKey(year, 10, 17), title: 'Επέτειος Πολυτεχνείου (σχολική εορτή)', kind: 'school' },
    { date: dateKey(year, 11, 25), title: 'Χριστούγεννα', kind: 'holiday' },
    { date: dateKey(year, 11, 26), title: 'Σύναξη της Θεοτόκου', kind: 'holiday' },
  ];
  return list.sort((a, b) => a.date.localeCompare(b.date));
}
