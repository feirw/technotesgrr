import React, { useEffect, useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  Trash2,
  BookOpenCheck,
  CalendarHeart,
  Clock,
} from 'lucide-react';
import {
  MONTH_NAMES,
  MONTH_NAMES_GENITIVE,
  PLANNER_YEAR,
  WEEKDAY_SHORT,
  dateKey,
  daysInMonth,
  formatDateKey,
  greekDates,
  monthGrid,
  parseDateKey,
} from './calendar';
import { MONTH_EMOJI, MONTH_QUOTES } from './data';
import { HEART } from './sprites';
import { PixelSprite } from './PixelArt';
import { emptyMonth, newId, type CheckItem, type MonthData, type StudyBlock } from './state';
import { Card, CheckList, FieldLabel, ProgressBar, usePlanner } from './ui';

export type DayMark = {
  title: string;
  kind: 'holiday' | 'school' | 'observance' | 'event' | 'exam' | 'reminder';
};

/** Όλες οι σημαντικές ημερομηνίες του έτους, ανά ημέρα. */
export function useDayMarks(): Record<string, DayMark[]> {
  const { months, pan } = usePlanner();
  return useMemo(() => {
    const marks: Record<string, DayMark[]> = {};
    const push = (date: string, mark: DayMark) => {
      if (!parseDateKey(date)) return;
      (marks[date] ??= []).push(mark);
    };
    for (const d of greekDates(PLANNER_YEAR)) push(d.date, { title: d.title, kind: d.kind });
    for (const m of Object.values(months.months))
      for (const e of m.events) push(e.date, { title: e.title, kind: 'event' });
    if (pan.startDate) push(pan.startDate, { title: 'Έναρξη Πανελληνίων 2027', kind: 'exam' });
    for (const s of pan.subjects) {
      if (s.date)
        push(s.date, {
          title: `Πανελλήνιες: ${s.name}${s.time ? ` (${s.time})` : ''}`,
          kind: 'exam',
        });
    }
    for (const r of pan.reminders)
      if (!r.done) push(r.date, { title: `Υπενθύμιση: ${r.text}`, kind: 'reminder' });
    return marks;
  }, [months, pan]);
}

const MARK_COLORS: Record<DayMark['kind'], string> = {
  holiday: '#ec4899',
  school: '#f59e0b',
  observance: '#a78bfa',
  event: '#60a5fa',
  exam: '#be185d',
  reminder: '#34d399',
};

const MARK_LABEL: Record<DayMark['kind'], string> = {
  holiday: 'Αργία',
  school: 'Σχολική εορτή',
  observance: 'Εορτή',
  event: 'Δικό σου',
  exam: 'Πανελλήνιες',
  reminder: 'Υπενθύμιση',
};

type Props = {
  monthIndex: number;
  onChangeMonth: (m: number) => void;
};

const MonthView: React.FC<Props> = ({ monthIndex, onChangeMonth }) => {
  const { months, setMonths, habits, setHabits, pan, focusDate, realToday } = usePlanner();
  const marks = useDayMarks();
  const month: MonthData = months.months[monthIndex] ?? emptyMonth();
  const weeks = useMemo(() => monthGrid(PLANNER_YEAR, monthIndex), [monthIndex]);
  const total = daysInMonth(PLANNER_YEAR, monthIndex);

  const defaultDay = useMemo(() => {
    const parsed = parseDateKey(focusDate);
    return parsed && parsed.monthIndex === monthIndex
      ? focusDate
      : dateKey(PLANNER_YEAR, monthIndex, 1);
  }, [focusDate, monthIndex]);
  const [selected, setSelected] = useState(defaultDay);
  useEffect(() => setSelected(defaultDay), [defaultDay]);

  const updateMonth = (fn: (m: MonthData) => MonthData) =>
    setMonths((prev) => ({
      ...prev,
      months: { ...prev.months, [monthIndex]: fn(prev.months[monthIndex] ?? emptyMonth()) },
    }));

  const setDaily = (date: string, items: CheckItem[]) =>
    setHabits((prev) => ({ ...prev, daily: { ...prev.daily, [date]: items } }));

  // --- Στατιστικά μήνα ---
  const monthDays = useMemo(
    () => Array.from({ length: total }, (_, i) => dateKey(PLANNER_YEAR, monthIndex, i + 1)),
    [total, monthIndex]
  );
  const dailyItems = monthDays.flatMap((d) => habits.daily[d] ?? []);
  const habitSlots = habits.habits.length * total;
  const habitChecks = habits.habits.reduce(
    (sum, h) => sum + monthDays.filter((d) => habits.log[h.id]?.[d]).length,
    0
  );
  const parts = [
    { done: month.goals.filter((g) => g.done).length, total: month.goals.length },
    { done: month.todos.filter((g) => g.done).length, total: month.todos.length },
    { done: month.study.filter((g) => g.done).length, total: month.study.length },
    { done: dailyItems.filter((g) => g.done).length, total: dailyItems.length },
  ];
  const doneSum = parts.reduce((s, p) => s + p.done, 0);
  const totalSum = parts.reduce((s, p) => s + p.total, 0);
  const overall = totalSum ? Math.round((doneSum / totalSum) * 100) : 0;
  const studyPlanned = month.study.reduce((s, b) => s + (Number(b.minutes) || 0), 0);
  const studyDoneMin = month.study
    .filter((b) => b.done)
    .reduce((s, b) => s + (Number(b.minutes) || 0), 0);

  const monthMarks = monthDays.flatMap((d) => (marks[d] ?? []).map((m) => ({ date: d, ...m })));
  const selectedMarks = marks[selected] ?? [];

  // --- Φόρμες ---
  const [eventDay, setEventDay] = useState(1);
  const [eventTitle, setEventTitle] = useState('');
  const addEvent = (e: React.FormEvent) => {
    e.preventDefault();
    const title = eventTitle.trim();
    if (!title) return;
    const date = dateKey(PLANNER_YEAR, monthIndex, Math.min(eventDay, total));
    updateMonth((m) => ({ ...m, events: [...m.events, { id: newId(), date, title }] }));
    setEventTitle('');
  };

  const [blockDay, setBlockDay] = useState(1);
  const [blockSubject, setBlockSubject] = useState('');
  const [blockTopic, setBlockTopic] = useState('');
  const [blockMinutes, setBlockMinutes] = useState(60);
  const addBlock = (e: React.FormEvent) => {
    e.preventDefault();
    const subject = blockSubject.trim();
    if (!subject) return;
    const block: StudyBlock = {
      id: newId(),
      date: dateKey(PLANNER_YEAR, monthIndex, Math.min(blockDay, total)),
      subject,
      topic: blockTopic.trim(),
      minutes: Math.max(5, Math.min(600, Number(blockMinutes) || 0)),
      done: false,
    };
    updateMonth((m) => ({
      ...m,
      study: [...m.study, block].sort((a, b) => a.date.localeCompare(b.date)),
    }));
    setBlockTopic('');
  };

  const dayOptions = Array.from({ length: total }, (_, i) => i + 1);

  return (
    <div className="space-y-6">
      {/* Επικεφαλίδα μήνα */}
      <div className="pp-card overflow-hidden p-4 sm:p-6">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            className="pp-ghost"
            onClick={() => onChangeMonth(monthIndex - 1)}
            disabled={monthIndex === 0}
            aria-label="Προηγούμενος μήνας"
          >
            <ChevronLeft className="h-5 w-5" aria-hidden />
          </button>
          <div className="text-center">
            <p className="text-xs font-black uppercase tracking-[0.2em] text-[color:var(--pp-pink-3)]">
              Μήνας {monthIndex + 1} από 12
            </p>
            <h2 className="mt-1 text-2xl font-black sm:text-4xl">
              <span aria-hidden>{MONTH_EMOJI[monthIndex]} </span>
              {MONTH_NAMES[monthIndex]} <span className="pp-digits">{PLANNER_YEAR}</span>
            </h2>
          </div>
          <button
            type="button"
            className="pp-ghost"
            onClick={() => onChangeMonth(monthIndex + 1)}
            disabled={monthIndex === 11}
            aria-label="Επόμενος μήνας"
          >
            <ChevronRight className="h-5 w-5" aria-hidden />
          </button>
        </div>
        <figure className="pp-card-soft mx-auto mt-4 flex max-w-2xl items-center gap-3 p-3 sm:p-4">
          <PixelSprite sprite={HEART} size={26} className="shrink-0" />
          <blockquote className="text-sm font-semibold italic sm:text-base">
            «{MONTH_QUOTES[monthIndex]}»
          </blockquote>
        </figure>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Ημερολόγιο */}
        <div className="space-y-6 lg:col-span-7">
          <Card title="Ημερολόγιο" emoji="📅" id="pp-month-cal">
            <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-black uppercase text-[color:var(--pp-muted)] sm:text-xs">
              {WEEKDAY_SHORT.map((d, i) => (
                <div key={d} className={i >= 5 ? 'text-[color:var(--pp-pink-3)]' : ''}>
                  {d}
                </div>
              ))}
            </div>
            <div
              className="mt-1 grid grid-cols-7 gap-1"
              role="grid"
              aria-label={`${MONTH_NAMES[monthIndex]} ${PLANNER_YEAR}`}
            >
              {weeks.flat().map((cell) => {
                const dayMarks = cell.inMonth ? (marks[cell.key] ?? []) : [];
                const tasks = cell.inMonth ? (habits.daily[cell.key] ?? []) : [];
                const isHoliday = dayMarks.some((m) => m.kind === 'holiday');
                return (
                  <button
                    key={cell.key}
                    type="button"
                    className="pp-day"
                    data-out={!cell.inMonth}
                    data-weekend={cell.weekday >= 5}
                    data-holiday={isHoliday}
                    data-today={cell.key === realToday}
                    aria-pressed={cell.key === selected}
                    disabled={!cell.inMonth}
                    tabIndex={cell.inMonth ? 0 : -1}
                    onClick={() => setSelected(cell.key)}
                    aria-label={`${formatDateKey(cell.key, true)}${dayMarks.length ? `, ${dayMarks.map((m) => m.title).join(', ')}` : ''}`}
                  >
                    <span className="pp-day-num pp-digits text-sm font-black sm:text-base">
                      {cell.day}
                    </span>
                    <span className="flex flex-wrap gap-0.5" aria-hidden>
                      {dayMarks.slice(0, 3).map((m, i) => (
                        <span
                          key={i}
                          className="block h-1.5 w-1.5 sm:h-2 sm:w-2"
                          style={{ background: MARK_COLORS[m.kind] }}
                        />
                      ))}
                      {tasks.length > 0 && (
                        <span className="hidden text-[9px] font-black leading-none sm:inline">
                          {tasks.filter((t) => t.done).length}/{tasks.length}
                        </span>
                      )}
                    </span>
                  </button>
                );
              })}
            </div>
            <ul className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-[11px] font-bold text-[color:var(--pp-muted)]">
              {(Object.keys(MARK_LABEL) as DayMark['kind'][]).map((k) => (
                <li key={k} className="flex items-center gap-1">
                  <span
                    className="block h-2 w-2"
                    style={{ background: MARK_COLORS[k] }}
                    aria-hidden
                  />
                  {MARK_LABEL[k]}
                </li>
              ))}
            </ul>
          </Card>

          <Card title={formatDateKey(selected, true)} emoji="🌟" id="pp-day">
            {selectedMarks.length > 0 && (
              <ul className="mb-3 space-y-1">
                {selectedMarks.map((m, i) => (
                  <li key={i} className="flex items-center gap-2 text-sm font-semibold">
                    <span
                      className="block h-2.5 w-2.5 shrink-0"
                      style={{ background: MARK_COLORS[m.kind] }}
                      aria-hidden
                    />
                    {m.title}
                  </li>
                ))}
              </ul>
            )}
            <p className="mb-2 text-xs font-black uppercase tracking-wide text-[color:var(--pp-muted)]">
              Daily tasks
            </p>
            <CheckList
              label="Εργασίες ημέρας"
              items={habits.daily[selected] ?? []}
              onChange={(items) => setDaily(selected, items)}
              placeholder="Νέα εργασία για αυτή τη μέρα"
              emptyText="Καμία εργασία ακόμα. Πρόσθεσε κάτι μικρό και εύκολο για αρχή."
            />
          </Card>
        </div>

        {/* Πρόοδος & ημερομηνίες */}
        <div className="space-y-6 lg:col-span-5">
          <Card title="Progress tracker" emoji="📈" id="pp-progress">
            <div className="mb-4 flex items-end justify-between">
              <p className="text-sm font-semibold text-[color:var(--pp-muted)]">
                Συνολική πρόοδος μήνα
              </p>
              <p className="pp-digits text-4xl font-black text-[color:var(--pp-pink-3)]">
                {overall}%
              </p>
            </div>
            <div className="space-y-3">
              <ProgressBar label="Monthly goals" value={parts[0].done} max={parts[0].total} />
              <ProgressBar label="To-do" value={parts[1].done} max={parts[1].total} />
              <ProgressBar label="Study blocks" value={parts[2].done} max={parts[2].total} />
              <ProgressBar label="Daily tasks" value={parts[3].done} max={parts[3].total} />
              <ProgressBar label="Habits" value={habitChecks} max={habitSlots} />
            </div>
          </Card>

          <Card title="Σημαντικές ημερομηνίες" emoji="📌" id="pp-dates">
            {monthMarks.length === 0 ? (
              <p className="text-sm text-[color:var(--pp-muted)]">
                Δεν υπάρχουν ακόμα σημαντικές ημερομηνίες αυτόν τον μήνα.
              </p>
            ) : (
              <ul className="space-y-1.5">
                {monthMarks.map((m, i) => (
                  <li key={`${m.date}-${i}`} className="flex items-start gap-2 text-sm">
                    <span className="pp-digits mt-0.5 w-7 shrink-0 text-right font-black text-[color:var(--pp-pink-3)]">
                      {parseDateKey(m.date)?.day}
                    </span>
                    <span
                      className="mt-1.5 block h-2 w-2 shrink-0"
                      style={{ background: MARK_COLORS[m.kind] }}
                      aria-hidden
                    />
                    <span className="flex-1">{m.title}</span>
                  </li>
                ))}
              </ul>
            )}
            {month.events.length > 0 && (
              <div className="mt-3 border-t-2 border-dashed border-[color:var(--pp-pink-1)] pt-3">
                <p className="mb-1 text-xs font-black uppercase text-[color:var(--pp-muted)]">
                  Δικές σου ημερομηνίες
                </p>
                <ul className="space-y-1">
                  {month.events.map((ev) => (
                    <li key={ev.id} className="flex items-center gap-2 text-sm">
                      <span className="flex-1">
                        {parseDateKey(ev.date)?.day} {MONTH_NAMES_GENITIVE[monthIndex]}: {ev.title}
                      </span>
                      <button
                        type="button"
                        className="p-1 text-[color:var(--pp-muted)] hover:text-[color:var(--pp-pink-3)]"
                        onClick={() =>
                          updateMonth((mm) => ({
                            ...mm,
                            events: mm.events.filter((x) => x.id !== ev.id),
                          }))
                        }
                        aria-label={`Διαγραφή: ${ev.title}`}
                      >
                        <Trash2 className="h-4 w-4" aria-hidden />
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <form onSubmit={addEvent} className="mt-3 flex flex-wrap gap-2">
              <select
                className="pp-input !w-20"
                value={eventDay}
                onChange={(e) => setEventDay(Number(e.target.value))}
                aria-label="Ημέρα"
              >
                {dayOptions.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
              <input
                className="pp-input min-w-0 flex-1"
                value={eventTitle}
                maxLength={120}
                onChange={(e) => setEventTitle(e.target.value)}
                placeholder="π.χ. Γενέθλια, διαγώνισμα φροντιστηρίου"
                aria-label="Τίτλος ημερομηνίας"
              />
              <button
                type="submit"
                className="pp-btn"
                disabled={!eventTitle.trim()}
                aria-label="Προσθήκη ημερομηνίας"
              >
                <CalendarHeart className="h-4 w-4" aria-hidden />
              </button>
            </form>
          </Card>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <Card title="Monthly goals" emoji="🎯" id="pp-goals">
          <CheckList
            label="Στόχοι μήνα"
            items={month.goals}
            onChange={(goals) => updateMonth((m) => ({ ...m, goals }))}
            placeholder="Νέος στόχος για τον μήνα"
            emptyText="Τι θέλεις να έχεις πετύχει μέχρι το τέλος του μήνα;"
          />
        </Card>
        <Card title="To-do list" emoji="✅" id="pp-todos">
          <CheckList
            label="To-do"
            items={month.todos}
            onChange={(todos) => updateMonth((m) => ({ ...m, todos }))}
            placeholder="Κάτι που πρέπει να γίνει"
            emptyText="Γράψε εδώ ό,τι δεν θέλεις να ξεχάσεις."
          />
        </Card>
      </div>

      <Card
        title="Study planner Πανελληνίων"
        icon={<BookOpenCheck className="h-5 w-5 text-[color:var(--pp-pink-3)]" aria-hidden />}
        id="pp-study"
        action={
          <span className="text-sm font-black text-[color:var(--pp-muted)]">
            <span className="pp-digits">
              {Math.round((studyDoneMin / 60) * 10) / 10}/
              {Math.round((studyPlanned / 60) * 10) / 10}
            </span>{' '}
            ώρες
          </span>
        }
      >
        <form onSubmit={addBlock} className="grid grid-cols-2 gap-2 sm:grid-cols-12">
          <div className="sm:col-span-2">
            <FieldLabel htmlFor="pp-block-day">Ημέρα</FieldLabel>
            <select
              id="pp-block-day"
              className="pp-input"
              value={blockDay}
              onChange={(e) => setBlockDay(Number(e.target.value))}
            >
              {dayOptions.map((d) => (
                <option key={d} value={d}>
                  {d} {MONTH_NAMES_GENITIVE[monthIndex].slice(0, 3)}
                </option>
              ))}
            </select>
          </div>
          <div className="sm:col-span-2">
            <FieldLabel htmlFor="pp-block-min">Λεπτά</FieldLabel>
            <input
              id="pp-block-min"
              type="number"
              min={5}
              max={600}
              step={5}
              className="pp-input"
              value={blockMinutes}
              onChange={(e) => setBlockMinutes(Number(e.target.value))}
            />
          </div>
          <div className="col-span-2 sm:col-span-3">
            <FieldLabel htmlFor="pp-block-subject">Μάθημα</FieldLabel>
            <input
              id="pp-block-subject"
              className="pp-input"
              list="pp-subject-list"
              value={blockSubject}
              maxLength={60}
              onChange={(e) => setBlockSubject(e.target.value)}
              placeholder="π.χ. Πληροφορική"
            />
            <datalist id="pp-subject-list">
              {pan.subjects.map((s) => (
                <option key={s.id} value={s.name} />
              ))}
            </datalist>
          </div>
          <div className="col-span-2 sm:col-span-4">
            <FieldLabel htmlFor="pp-block-topic">Ενότητα</FieldLabel>
            <input
              id="pp-block-topic"
              className="pp-input"
              value={blockTopic}
              maxLength={120}
              onChange={(e) => setBlockTopic(e.target.value)}
              placeholder="π.χ. Πίνακες, επανάληψη"
            />
          </div>
          <div className="col-span-2 flex items-end sm:col-span-1">
            <button
              type="submit"
              className="pp-btn w-full"
              disabled={!blockSubject.trim()}
              aria-label="Προσθήκη study block"
            >
              <Plus className="h-4 w-4" aria-hidden />
            </button>
          </div>
        </form>

        {month.study.length === 0 ? (
          <p className="mt-4 text-sm text-[color:var(--pp-muted)]">
            Μοίρασε την ύλη σε μικρά κομμάτια μέσα στον μήνα. Κάθε ολοκληρωμένο block δίνει XP στο
            γατάκι σου.
          </p>
        ) : (
          <ul className="mt-4 divide-y-2 divide-dashed divide-[color:var(--pp-pink-1)]">
            {month.study.map((b) => (
              <li key={b.id} className="flex items-center gap-3 py-2">
                <input
                  type="checkbox"
                  className="pp-check"
                  checked={b.done}
                  onChange={() =>
                    updateMonth((m) => ({
                      ...m,
                      study: m.study.map((x) => (x.id === b.id ? { ...x, done: !x.done } : x)),
                    }))
                  }
                  aria-label={`Ολοκληρώθηκε: ${b.subject} ${b.topic}`}
                />
                <span className="pp-digits w-10 shrink-0 text-center text-sm font-black text-[color:var(--pp-pink-3)]">
                  {parseDateKey(b.date)?.day}/{monthIndex + 1}
                </span>
                <span
                  className={`min-w-0 flex-1 text-sm ${b.done ? 'line-through opacity-60' : ''}`}
                >
                  <strong>{b.subject}</strong>
                  {b.topic && <span className="text-[color:var(--pp-muted)]"> · {b.topic}</span>}
                </span>
                <span className="flex shrink-0 items-center gap-1 text-xs font-bold text-[color:var(--pp-muted)]">
                  <Clock className="h-3.5 w-3.5" aria-hidden />
                  {b.minutes}′
                </span>
                <button
                  type="button"
                  className="p-1 text-[color:var(--pp-muted)] hover:text-[color:var(--pp-pink-3)]"
                  onClick={() =>
                    updateMonth((m) => ({ ...m, study: m.study.filter((x) => x.id !== b.id) }))
                  }
                  aria-label={`Διαγραφή: ${b.subject}`}
                >
                  <Trash2 className="h-4 w-4" aria-hidden />
                </button>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card title="Σημειώσεις" emoji="📝" id="pp-notes">
        <textarea
          className="pp-input min-h-[10rem]"
          value={month.notes}
          maxLength={5000}
          onChange={(e) => updateMonth((m) => ({ ...m, notes: e.target.value }))}
          placeholder="Σκέψεις, ιδέες και ό,τι θέλεις να θυμάσαι από αυτόν τον μήνα..."
          aria-label="Σημειώσεις μήνα"
        />
      </Card>
    </div>
  );
};

export default MonthView;
