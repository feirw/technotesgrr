import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Plus, Trash2 } from 'lucide-react';
import {
  MONTH_NAMES,
  PLANNER_YEAR,
  WEEKDAY_SHORT,
  clampToPlannerYear,
  dateKey,
  daysInMonth,
  formatDateKey,
  weekOf,
  weekdayMondayFirst,
  yearWeeks,
} from './calendar';
import { HABIT_COLORS } from './data';
import { newId } from './state';
import { Card, CheckList, FieldLabel, usePlanner } from './ui';

/** Τρέχον σερί που καταλήγει σήμερα (ή χθες, αν δεν έχει τσεκαριστεί ακόμα σήμερα). */
function currentStreak(log: Record<string, boolean> | undefined, today: string): number {
  if (!log) return 0;
  const step = (key: string) => {
    const d = new Date(`${key}T00:00:00Z`);
    d.setUTCDate(d.getUTCDate() - 1);
    return d.toISOString().slice(0, 10);
  };
  let cursor = log[today] ? today : step(today);
  let count = 0;
  while (log[cursor]) {
    count += 1;
    cursor = step(cursor);
  }
  return count;
}

const HabitTracker: React.FC<{ monthIndex: number; onChangeMonth: (m: number) => void }> = ({
  monthIndex,
  onChangeMonth,
}) => {
  const { habits, setHabits, realToday } = usePlanner();
  const [name, setName] = useState('');
  const [color, setColor] = useState(HABIT_COLORS[0]);
  const total = daysInMonth(PLANNER_YEAR, monthIndex);
  const days = useMemo(
    () => Array.from({ length: total }, (_, i) => dateKey(PLANNER_YEAR, monthIndex, i + 1)),
    [total, monthIndex]
  );

  const toggle = (habitId: string, day: string) =>
    setHabits((prev) => {
      const log = { ...(prev.log[habitId] ?? {}) };
      if (log[day]) delete log[day];
      else log[day] = true;
      return { ...prev, log: { ...prev.log, [habitId]: log } };
    });

  return (
    <Card
      title="Habit tracker"
      emoji="🌱"
      id="pp-habits"
      action={
        <div className="flex items-center gap-1">
          <button
            type="button"
            className="pp-ghost !min-h-9 !min-w-9 !p-1"
            disabled={monthIndex === 0}
            onClick={() => onChangeMonth(monthIndex - 1)}
            aria-label="Προηγούμενος μήνας"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden />
          </button>
          <span className="min-w-[6.5rem] text-center text-sm font-black">
            {MONTH_NAMES[monthIndex]}
          </span>
          <button
            type="button"
            className="pp-ghost !min-h-9 !min-w-9 !p-1"
            disabled={monthIndex === 11}
            onClick={() => onChangeMonth(monthIndex + 1)}
            aria-label="Επόμενος μήνας"
          >
            <ChevronRight className="h-4 w-4" aria-hidden />
          </button>
        </div>
      }
    >
      <div className="-mx-4 overflow-x-auto px-4 pb-2 sm:-mx-5 sm:px-5">
        <table className="border-separate border-spacing-[3px] text-xs">
          <thead>
            <tr>
              <th className="sticky left-0 z-10 min-w-[9rem] bg-[color:var(--pp-surface)] pr-2 text-left font-black text-[color:var(--pp-muted)]">
                Habit
              </th>
              {days.map((d, i) => {
                const wd = weekdayMondayFirst(PLANNER_YEAR, monthIndex, i + 1);
                return (
                  <th
                    key={d}
                    className={`w-6 text-center font-black ${wd >= 5 ? 'text-[color:var(--pp-pink-3)]' : 'text-[color:var(--pp-muted)]'}`}
                  >
                    <span className="block text-[9px] leading-none">
                      {WEEKDAY_SHORT[wd].slice(0, 2)}
                    </span>
                    <span className="pp-digits">{i + 1}</span>
                  </th>
                );
              })}
              <th className="pl-2 text-left font-black text-[color:var(--pp-muted)]">Σύνολο</th>
            </tr>
          </thead>
          <tbody>
            {habits.habits.map((h) => {
              const log = habits.log[h.id] ?? {};
              const count = days.filter((d) => log[d]).length;
              return (
                <tr key={h.id}>
                  <th className="sticky left-0 z-10 max-w-[11rem] bg-[color:var(--pp-surface)] pr-2 text-left align-middle">
                    <span className="flex items-center gap-1.5">
                      <span
                        className="block h-3 w-3 shrink-0"
                        style={{ background: h.color }}
                        aria-hidden
                      />
                      <span className="truncate text-[13px] font-bold" title={h.name}>
                        {h.name}
                      </span>
                      <button
                        type="button"
                        className="ml-auto shrink-0 p-0.5 text-[color:var(--pp-muted)] hover:text-[color:var(--pp-pink-3)]"
                        onClick={() => {
                          if (!window.confirm(`Διαγραφή του habit «${h.name}»;`)) return;
                          setHabits((prev) => {
                            const log2 = { ...prev.log };
                            delete log2[h.id];
                            return {
                              ...prev,
                              habits: prev.habits.filter((x) => x.id !== h.id),
                              log: log2,
                            };
                          });
                        }}
                        aria-label={`Διαγραφή habit ${h.name}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden />
                      </button>
                    </span>
                  </th>
                  {days.map((d) => {
                    const on = !!log[d];
                    return (
                      <td key={d} className="p-0">
                        <button
                          type="button"
                          onClick={() => toggle(h.id, d)}
                          aria-pressed={on}
                          aria-label={`${h.name}, ${formatDateKey(d)}`}
                          className={`block h-6 w-6 border-2 transition-transform active:scale-90 ${
                            d === realToday
                              ? 'border-dashed border-[color:var(--pp-ink)]'
                              : 'border-[color:var(--pp-pink-1)]'
                          }`}
                          style={{ background: on ? h.color : 'transparent' }}
                        />
                      </td>
                    );
                  })}
                  <td className="pp-digits pl-2 text-sm font-black">
                    {count}
                    <span className="text-[color:var(--pp-muted)]">/{total}</span>
                    <span className="ml-1 text-[color:var(--pp-pink-3)]" title="Τρέχον σερί">
                      🔥{currentStreak(log, realToday)}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <form
        className="mt-4 flex flex-wrap items-end gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (!name.trim()) return;
          setHabits((prev) => ({
            ...prev,
            habits: [...prev.habits, { id: newId(), name: name.trim(), color }],
          }));
          setName('');
        }}
      >
        <div className="min-w-[12rem] flex-1">
          <FieldLabel htmlFor="pp-habit-name">Νέο habit</FieldLabel>
          <input
            id="pp-habit-name"
            className="pp-input"
            value={name}
            maxLength={50}
            onChange={(e) => setName(e.target.value)}
            placeholder="π.χ. 20 λεπτά επανάληψη"
          />
        </div>
        <div className="flex gap-1" role="radiogroup" aria-label="Χρώμα habit">
          {HABIT_COLORS.map((c) => (
            <button
              key={c}
              type="button"
              role="radio"
              aria-checked={color === c}
              aria-label={`Χρώμα ${c}`}
              onClick={() => setColor(c)}
              className={`h-8 w-8 border-2 ${color === c ? 'border-[color:var(--pp-ink)]' : 'border-transparent'}`}
              style={{ background: c }}
            />
          ))}
        </div>
        <button type="submit" className="pp-btn" disabled={!name.trim()}>
          <Plus className="h-4 w-4" aria-hidden /> Προσθήκη
        </button>
      </form>
    </Card>
  );
};

const DailyTasks: React.FC = () => {
  const { habits, setHabits, focusDate } = usePlanner();
  const [date, setDate] = useState(focusDate);
  const shift = (days: number) => {
    const d = new Date(`${date}T00:00:00Z`);
    d.setUTCDate(d.getUTCDate() + days);
    setDate(clampToPlannerYear(d.toISOString().slice(0, 10)));
  };
  const valid = /^\d{4}-\d{2}-\d{2}$/.test(date);

  return (
    <Card title="Daily tasks" emoji="☀️" id="pp-daily">
      <div className="mb-3 flex items-center gap-1">
        <button
          type="button"
          className="pp-ghost !min-h-10 !min-w-10 !p-1"
          onClick={() => shift(-1)}
          aria-label="Προηγούμενη ημέρα"
        >
          <ChevronLeft className="h-4 w-4" aria-hidden />
        </button>
        <input
          type="date"
          className="pp-input text-center font-bold"
          min={`${PLANNER_YEAR}-01-01`}
          max={`${PLANNER_YEAR}-12-31`}
          value={date}
          onChange={(e) => e.target.value && setDate(clampToPlannerYear(e.target.value))}
          aria-label="Ημέρα"
        />
        <button
          type="button"
          className="pp-ghost !min-h-10 !min-w-10 !p-1"
          onClick={() => shift(1)}
          aria-label="Επόμενη ημέρα"
        >
          <ChevronRight className="h-4 w-4" aria-hidden />
        </button>
      </div>
      <p className="mb-3 text-sm font-black text-[color:var(--pp-pink-3)]">
        {valid ? formatDateKey(date, true) : ''}
      </p>
      {valid && (
        <CheckList
          label="Εργασίες ημέρας"
          items={habits.daily[date] ?? []}
          onChange={(items) =>
            setHabits((prev) => ({ ...prev, daily: { ...prev.daily, [date]: items } }))
          }
          placeholder="Τι θα κάνεις σήμερα;"
          emptyText="Τρία μικρά tasks την ημέρα είναι ήδη μεγάλη νίκη."
        />
      )}
    </Card>
  );
};

const WeeklyGoals: React.FC = () => {
  const { habits, setHabits, focusDate } = usePlanner();
  const weeks = useMemo(() => yearWeeks(PLANNER_YEAR), []);
  const [index, setIndex] = useState(() => weekOf(focusDate)?.index ?? 1);
  const week = weeks[index - 1];

  return (
    <Card title="Weekly goals" emoji="⭐" id="pp-weekly-goals">
      <div className="mb-3 flex items-center justify-between gap-1">
        <button
          type="button"
          className="pp-ghost !min-h-10 !min-w-10 !p-1"
          disabled={index <= 1}
          onClick={() => setIndex((i) => i - 1)}
          aria-label="Προηγούμενη εβδομάδα"
        >
          <ChevronLeft className="h-4 w-4" aria-hidden />
        </button>
        <div className="text-center">
          <p className="text-xs font-black uppercase tracking-wide text-[color:var(--pp-muted)]">
            Εβδομάδα <span className="pp-digits">{index}</span>
          </p>
          <p className="text-sm font-black">
            {formatDateKey(week.start).replace(/ \d{4}$/, '')} έως {formatDateKey(week.end)}
          </p>
        </div>
        <button
          type="button"
          className="pp-ghost !min-h-10 !min-w-10 !p-1"
          disabled={index >= weeks.length}
          onClick={() => setIndex((i) => i + 1)}
          aria-label="Επόμενη εβδομάδα"
        >
          <ChevronRight className="h-4 w-4" aria-hidden />
        </button>
      </div>
      <CheckList
        label="Στόχοι εβδομάδας"
        items={habits.weekly[index] ?? []}
        onChange={(items) =>
          setHabits((prev) => ({ ...prev, weekly: { ...prev.weekly, [index]: items } }))
        }
        placeholder="Στόχος για αυτή την εβδομάδα"
        emptyText="Όταν ολοκληρώνεις όλους τους στόχους μιας εβδομάδας, κερδίζεις achievement."
      />
    </Card>
  );
};

const HabitsView: React.FC<{ monthIndex: number; onChangeMonth: (m: number) => void }> = ({
  monthIndex,
  onChangeMonth,
}) => {
  const { stats } = usePlanner();
  return (
    <div className="space-y-6">
      <HabitTracker monthIndex={monthIndex} onChangeMonth={onChangeMonth} />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <DailyTasks />
        <WeeklyGoals />
      </div>
      <p className="text-center text-sm font-semibold text-[color:var(--pp-muted)]">
        Καλύτερο σερί habit μέχρι τώρα:{' '}
        <span className="pp-digits font-black text-[color:var(--pp-pink-3)]">
          {stats.bestHabitStreak}
        </span>{' '}
        ημέρες
      </p>
    </div>
  );
};

export default HabitsView;
