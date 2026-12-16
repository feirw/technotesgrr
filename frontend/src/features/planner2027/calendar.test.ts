import { describe, expect, test } from 'bun:test';
import {
  daysInMonth,
  greekDates,
  isLeapYear,
  monthGrid,
  orthodoxEaster,
  weekdayMondayFirst,
  yearDays,
  yearWeeks,
} from './calendar';

describe('ημερολόγιο 2027', () => {
  test('το 2027 δεν είναι δίσεκτο και έχει 365 ημέρες', () => {
    expect(isLeapYear(2027)).toBe(false);
    expect(daysInMonth(2027, 1)).toBe(28);
    expect(yearDays(2027)).toHaveLength(365);
  });

  test('σωστός αριθμός ημερών ανά μήνα', () => {
    const expected = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
    expect(expected.map((_, m) => daysInMonth(2027, m))).toEqual(expected);
  });

  test('1 Ιανουαρίου και 31 Δεκεμβρίου 2027 είναι Παρασκευή', () => {
    expect(weekdayMondayFirst(2027, 0, 1)).toBe(4);
    expect(weekdayMondayFirst(2027, 11, 31)).toBe(4);
  });

  test('η πρώτη ημέρα κάθε μήνα πέφτει στη σωστή ημέρα (0 = Δευτέρα)', () => {
    // Ιαν Παρ, Φεβ Δευ, Μαρ Δευ, Απρ Πέμ, Μαΐ Σάβ, Ιουν Τρί, Ιουλ Πέμ, Αυγ Κυρ, Σεπ Τετ, Οκτ Παρ, Νοε Δευ, Δεκ Τετ
    expect(Array.from({ length: 12 }, (_, m) => weekdayMondayFirst(2027, m, 1))).toEqual([
      4, 0, 0, 3, 5, 1, 3, 6, 2, 4, 0, 2,
    ]);
  });

  test('το πλέγμα κάθε μήνα ξεκινά Δευτέρα και περιέχει όλες τις ημέρες μία φορά', () => {
    for (let m = 0; m < 12; m += 1) {
      const weeks = monthGrid(2027, m);
      for (const week of weeks) expect(week).toHaveLength(7);
      const inMonth = weeks.flat().filter((c) => c.inMonth);
      expect(inMonth.map((c) => c.day)).toEqual(
        Array.from({ length: daysInMonth(2027, m) }, (_, i) => i + 1)
      );
      expect(weeks[0][inMonth[0].weekday].day).toBe(1);
    }
    // Ο Φεβρουάριος 2027 ξεκινά Δευτέρα και τελειώνει Κυριακή: ακριβώς 4 εβδομάδες.
    expect(monthGrid(2027, 1)).toHaveLength(4);
  });

  test('εβδομάδες του έτους', () => {
    const weeks = yearWeeks(2027);
    expect(weeks[0].start).toBe('2026-12-28');
    expect(weeks[weeks.length - 1].end).toBe('2028-01-02');
    expect(weeks).toHaveLength(53);
  });

  test('Πάσχα και κινητές εορτές', () => {
    expect(orthodoxEaster(2024)).toBe('2024-05-05');
    expect(orthodoxEaster(2025)).toBe('2025-04-20');
    expect(orthodoxEaster(2026)).toBe('2026-04-12');
    expect(orthodoxEaster(2027)).toBe('2027-05-02');
    const byTitle = Object.fromEntries(greekDates(2027).map((d) => [d.title, d.date]));
    expect(byTitle['Καθαρά Δευτέρα']).toBe('2027-03-15');
    expect(byTitle['Αγίου Πνεύματος']).toBe('2027-06-21');
    expect(weekdayMondayFirst(2027, 2, 15)).toBe(0);
    expect(weekdayMondayFirst(2027, 5, 21)).toBe(0);
  });
});
