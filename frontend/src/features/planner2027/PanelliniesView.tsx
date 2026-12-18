import React, { useEffect, useMemo, useState } from 'react';
import { AlertCircle, BellRing, GraduationCap, Plus, Trash2 } from 'lucide-react';
import { PLANNER_YEAR, WEEKDAY_NAMES, formatDateKey, parseDateKey } from './calendar';
import { prepPhase } from './data';
import { PixelCat, PixelSprite } from './PixelArt';
import { STAR } from './sprites';
import {
  newId,
  type ExamScore,
  type PanState,
  type RevisionItem,
  type ScheduleEntry,
} from './state';
import { Card, CheckList, FieldLabel, ProgressBar, usePlanner } from './ui';

const MIN_DATE = `${PLANNER_YEAR}-01-01`;
const MAX_DATE = `${PLANNER_YEAR}-12-31`;

/** Τοπική ημερομηνία/ώρα έναρξης εξέτασης. Χωρίς ώρα, μετράμε ως την αρχή της ημέρας. */
function examMoment(date: string, time?: string): number | null {
  const parsed = parseDateKey(date);
  if (!parsed) return null;
  const [h, m] = /^\d{2}:\d{2}$/.test(time ?? '')
    ? (time as string).split(':').map(Number)
    : [0, 0];
  return new Date(parsed.year, parsed.monthIndex, parsed.day, h, m).getTime();
}

function useNow(intervalMs = 1000): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), intervalMs);
    return () => window.clearInterval(id);
  }, [intervalMs]);
  return now;
}

const Countdown: React.FC = () => {
  const { pan, setPan, habits } = usePlanner();
  const now = useNow();

  const target = useMemo(() => {
    const candidates: { label: string; at: number }[] = [];
    const start = examMoment(pan.startDate);
    if (start !== null) candidates.push({ label: 'την έναρξη των Πανελληνίων 2027', at: start });
    for (const s of pan.subjects) {
      const at = examMoment(s.date, s.time);
      if (at !== null) candidates.push({ label: `${s.name}`, at });
    }
    if (!candidates.length) return null;
    candidates.sort((a, b) => a.at - b.at);
    const first = candidates[0];
    const upcoming = candidates.find((c) => c.at > now);
    return { first, upcoming, last: candidates[candidates.length - 1] };
  }, [pan.startDate, pan.subjects, now]);

  const focus = target?.upcoming ?? null;
  const diff = focus ? focus.at - now : 0;
  // Πριν την έναρξη: ημέρες που μένουν. Κατά τη διάρκεια των εξετάσεων: 0. Μετά: -1.
  const daysLeft = !target
    ? null
    : now < target.first.at
      ? Math.ceil((target.first.at - now) / 86_400_000)
      : focus
        ? 0
        : -1;
  const phase = prepPhase(daysLeft);

  const [msgIndex, setMsgIndex] = useState(0);
  useEffect(() => {
    const id = window.setInterval(() => setMsgIndex((i) => i + 1), 7000);
    return () => window.clearInterval(id);
  }, []);
  const message = phase.messages[msgIndex % phase.messages.length];

  const parts = [
    { label: 'Ημέρες', value: Math.floor(diff / 86_400_000) },
    { label: 'Ώρες', value: Math.floor((diff / 3_600_000) % 24) },
    { label: 'Λεπτά', value: Math.floor((diff / 60_000) % 60) },
    { label: 'Δευτ.', value: Math.floor((diff / 1000) % 60) },
  ];

  return (
    <div className="pp-card overflow-hidden p-5 sm:p-7">
      <div className="grid grid-cols-1 items-center gap-6 lg:grid-cols-[1fr_auto]">
        <div>
          <p className="flex items-center gap-2 text-xs font-black uppercase tracking-[0.2em] text-[color:var(--pp-pink-3)]">
            <PixelSprite sprite={STAR} size={14} /> Special Edition
          </p>
          <h2 className="mt-1 text-2xl font-black sm:text-3xl">Countdown Πανελλήνιες 2027</h2>
          {focus ? (
            <>
              <p className="mt-2 text-sm font-semibold text-[color:var(--pp-muted)]">
                Μέχρι {focus.label}
              </p>
              <div className="mt-4 grid max-w-xl grid-cols-4 gap-2 sm:gap-3" aria-live="off">
                {parts.map((p) => (
                  <div key={p.label} className="pp-card-soft px-1 py-3 text-center">
                    <div className="pp-digits text-3xl font-black text-[color:var(--pp-pink-3)] sm:text-5xl">
                      {String(Math.max(0, p.value)).padStart(2, '0')}
                    </div>
                    <div className="mt-1 text-[10px] font-black uppercase tracking-wide text-[color:var(--pp-muted)] sm:text-xs">
                      {p.label}
                    </div>
                  </div>
                ))}
              </div>
            </>
          ) : target ? (
            <p className="mt-3 text-lg font-black">
              Οι εξετάσεις που έχεις καταχωρίσει ολοκληρώθηκαν. Μπράβο σου! 🎉
            </p>
          ) : (
            <p className="mt-3 max-w-xl text-sm font-semibold text-[color:var(--pp-muted)]">
              Το countdown ξεκινά μόλις συμπληρώσεις ημερομηνία. Οι επίσημες ημερομηνίες
              ανακοινώνονται από το Υπουργείο Παιδείας.
            </p>
          )}

          <div className="mt-5 grid max-w-xl grid-cols-1 gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
            <div>
              <FieldLabel htmlFor="pp-start-date">
                Ημερομηνία έναρξης (όταν ανακοινωθεί επίσημα)
              </FieldLabel>
              <input
                id="pp-start-date"
                type="date"
                min={MIN_DATE}
                max={MAX_DATE}
                className="pp-input"
                value={pan.startDate}
                onChange={(e) => setPan((p) => ({ ...p, startDate: e.target.value }))}
              />
            </div>
            {pan.startDate && (
              <button
                type="button"
                className="pp-ghost"
                onClick={() => setPan((p) => ({ ...p, startDate: '' }))}
              >
                Καθαρισμός
              </button>
            )}
          </div>
          <p className="mt-2 flex items-start gap-1.5 text-xs text-[color:var(--pp-muted)]">
            <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
            Δεν προσυμπληρώνουμε ημερομηνίες. Έλεγξε πάντα το επίσημο πρόγραμμα εξετάσεων πριν τις
            καταχωρίσεις.
          </p>
        </div>

        <div className="pp-card-soft flex flex-col items-center gap-2 p-4 text-center lg:w-64">
          <PixelCat size={110} equipped={habits.cat.equipped} />
          <p className="text-xs font-black uppercase tracking-wide text-[color:var(--pp-pink-3)]">
            {phase.title}
          </p>
          <p className="min-h-[3.5rem] text-sm font-semibold" aria-live="polite">
            {message}
          </p>
        </div>
      </div>
    </div>
  );
};

const SubjectsCard: React.FC = () => {
  const { pan, setPan } = usePlanner();
  const [name, setName] = useState('');
  const update = (id: string, patch: Partial<PanState['subjects'][number]>) =>
    setPan((p) => ({
      ...p,
      subjects: p.subjects.map((s) => (s.id === id ? { ...s, ...patch } : s)),
    }));

  return (
    <Card title="Μαθήματα και ημερομηνίες" emoji="🗓️" id="pp-subjects">
      <ul className="space-y-3">
        {pan.subjects.map((s) => (
          <li
            key={s.id}
            className="pp-card-soft grid grid-cols-2 gap-2 p-3 sm:grid-cols-[1fr_10rem_7rem_auto] sm:items-center"
          >
            <input
              className="pp-input col-span-2 font-bold sm:col-span-1"
              value={s.name}
              maxLength={60}
              onChange={(e) => update(s.id, { name: e.target.value })}
              aria-label="Όνομα μαθήματος"
            />
            <input
              type="date"
              min={MIN_DATE}
              max={MAX_DATE}
              className="pp-input"
              value={s.date}
              onChange={(e) => update(s.id, { date: e.target.value })}
              aria-label={`Ημερομηνία εξέτασης ${s.name}`}
            />
            <input
              type="time"
              className="pp-input"
              value={s.time}
              onChange={(e) => update(s.id, { time: e.target.value })}
              aria-label={`Ώρα εξέτασης ${s.name}`}
            />
            <button
              type="button"
              className="pp-ghost col-span-2 sm:col-span-1"
              onClick={() => {
                if (window.confirm(`Διαγραφή του μαθήματος «${s.name}»;`)) {
                  setPan((p) => ({ ...p, subjects: p.subjects.filter((x) => x.id !== s.id) }));
                }
              }}
              aria-label={`Διαγραφή ${s.name}`}
            >
              <Trash2 className="h-4 w-4" aria-hidden />
            </button>
          </li>
        ))}
      </ul>
      <p className="mt-2 text-xs text-[color:var(--pp-muted)]">
        Ημερομηνία και ώρα μένουν κενά μέχρι να ανακοινωθεί το επίσημο πρόγραμμα.
      </p>
      <form
        className="mt-3 flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (!name.trim()) return;
          setPan((p) => ({
            ...p,
            subjects: [...p.subjects, { id: newId(), name: name.trim(), date: '', time: '' }],
          }));
          setName('');
        }}
      >
        <input
          className="pp-input"
          value={name}
          maxLength={60}
          onChange={(e) => setName(e.target.value)}
          placeholder="Πρόσθεσε μάθημα"
          aria-label="Νέο μάθημα"
        />
        <button
          type="submit"
          className="pp-btn shrink-0"
          disabled={!name.trim()}
          aria-label="Προσθήκη μαθήματος"
        >
          <Plus className="h-4 w-4" aria-hidden />
        </button>
      </form>
    </Card>
  );
};

const WeeklySchedule: React.FC = () => {
  const { pan, setPan } = usePlanner();
  const [drafts, setDrafts] = useState<Record<number, { time: string; text: string }>>({});

  const add = (day: number) => {
    const d = drafts[day];
    if (!d?.text.trim()) return;
    const entry: ScheduleEntry = { id: newId(), time: d.time, text: d.text.trim() };
    setPan((p) => {
      const list = [...(p.weekly[day] ?? []), entry].sort((a, b) =>
        (a.time || '99').localeCompare(b.time || '99')
      );
      return { ...p, weekly: { ...p.weekly, [day]: list } };
    });
    setDrafts((prev) => ({ ...prev, [day]: { time: d.time, text: '' } }));
  };

  return (
    <Card title="Εβδομαδιαίο πρόγραμμα μελέτης" emoji="⏰" id="pp-weekly">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4 2xl:grid-cols-7">
        {WEEKDAY_NAMES.map((dayName, day) => (
          <div key={dayName} className="pp-card-soft flex flex-col p-3">
            <p
              className={`mb-2 text-sm font-black ${day >= 5 ? 'text-[color:var(--pp-pink-3)]' : ''}`}
            >
              {dayName}
            </p>
            <ul className="mb-2 flex-1 space-y-1">
              {(pan.weekly[day] ?? []).map((e) => (
                <li key={e.id} className="flex items-start gap-1.5 text-sm">
                  {e.time && (
                    <span className="pp-digits shrink-0 font-black text-[color:var(--pp-pink-3)]">
                      {e.time}
                    </span>
                  )}
                  <span className="flex-1 break-words">{e.text}</span>
                  <button
                    type="button"
                    className="shrink-0 p-0.5 text-[color:var(--pp-muted)] hover:text-[color:var(--pp-pink-3)]"
                    onClick={() =>
                      setPan((p) => ({
                        ...p,
                        weekly: {
                          ...p.weekly,
                          [day]: (p.weekly[day] ?? []).filter((x) => x.id !== e.id),
                        },
                      }))
                    }
                    aria-label={`Διαγραφή: ${e.text}`}
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden />
                  </button>
                </li>
              ))}
            </ul>
            <form
              className="flex flex-col gap-1.5"
              onSubmit={(ev) => {
                ev.preventDefault();
                add(day);
              }}
            >
              <input
                type="time"
                className="pp-input !min-h-9 !py-1"
                value={drafts[day]?.time ?? ''}
                onChange={(ev) =>
                  setDrafts((prev) => ({
                    ...prev,
                    [day]: { text: prev[day]?.text ?? '', time: ev.target.value },
                  }))
                }
                aria-label={`Ώρα για ${dayName}`}
              />
              <div className="flex gap-1.5">
                <input
                  className="pp-input !min-h-9 !py-1"
                  value={drafts[day]?.text ?? ''}
                  maxLength={80}
                  onChange={(ev) =>
                    setDrafts((prev) => ({
                      ...prev,
                      [day]: { time: prev[day]?.time ?? '', text: ev.target.value },
                    }))
                  }
                  placeholder="Μάθημα"
                  aria-label={`Μελέτη για ${dayName}`}
                />
                <button
                  type="submit"
                  className="pp-btn !min-h-9 shrink-0 !px-2"
                  aria-label={`Προσθήκη για ${dayName}`}
                >
                  <Plus className="h-4 w-4" aria-hidden />
                </button>
              </div>
            </form>
          </div>
        ))}
      </div>
    </Card>
  );
};

const CLASS_KINDS = [
  { id: 'school' as const, label: 'Σχολείο' },
  { id: 'frontistirio' as const, label: 'Φροντιστήριο' },
];

const ClassTimetableCard: React.FC = () => {
  const { pan, setPan } = usePlanner();
  const [kind, setKind] = useState<(typeof CLASS_KINDS)[number]['id']>('school');
  const [drafts, setDrafts] = useState<Record<number, { time: string; text: string }>>({});
  const entries = pan.timetable?.[kind] ?? {};

  const updateKind = (next: Record<string, ScheduleEntry[]>) =>
    setPan((p) => ({
      ...p,
      timetable: { ...p.timetable, [kind]: next },
    }));

  const add = (day: number) => {
    const d = drafts[day];
    if (!d?.text.trim()) return;
    const entry: ScheduleEntry = { id: newId(), time: d.time, text: d.text.trim() };
    const list = [...(entries[day] ?? []), entry].sort((a, b) =>
      (a.time || '99').localeCompare(b.time || '99')
    );
    updateKind({ ...entries, [day]: list });
    setDrafts((prev) => ({ ...prev, [day]: { time: d.time, text: '' } }));
  };

  return (
    <Card title="Πρόγραμμα σχολείου και φροντιστηρίου" emoji="🏫" id="pp-class-timetable">
      <div className="mb-4 flex gap-1.5" role="tablist" aria-label="Πού γίνεται το μάθημα">
        {CLASS_KINDS.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            className="pp-chip"
            aria-selected={kind === item.id}
            onClick={() => setKind(item.id)}
          >
            {item.label}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4 2xl:grid-cols-7">
        {WEEKDAY_NAMES.map((dayName, day) => (
          <div key={dayName} className="pp-card-soft flex flex-col p-3">
            <p
              className={`mb-2 text-sm font-black ${day >= 5 ? 'text-[color:var(--pp-pink-3)]' : ''}`}
            >
              {dayName}
            </p>
            <ul className="mb-2 flex-1 space-y-1">
              {(entries[day] ?? []).map((e) => (
                <li key={e.id} className="flex items-start gap-1.5 text-sm">
                  {e.time && (
                    <span className="pp-digits shrink-0 font-black text-[color:var(--pp-pink-3)]">
                      {e.time}
                    </span>
                  )}
                  <span className="flex-1 break-words">{e.text}</span>
                  <button
                    type="button"
                    className="shrink-0 p-0.5 text-[color:var(--pp-muted)] hover:text-[color:var(--pp-pink-3)]"
                    onClick={() =>
                      updateKind({
                        ...entries,
                        [day]: (entries[day] ?? []).filter((x) => x.id !== e.id),
                      })
                    }
                    aria-label={`Διαγραφή: ${e.text}`}
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden />
                  </button>
                </li>
              ))}
            </ul>
            <form
              className="flex flex-col gap-1.5"
              onSubmit={(ev) => {
                ev.preventDefault();
                add(day);
              }}
            >
              <input
                type="time"
                className="pp-input !min-h-9 !py-1"
                value={drafts[day]?.time ?? ''}
                onChange={(ev) =>
                  setDrafts((prev) => ({
                    ...prev,
                    [day]: { text: prev[day]?.text ?? '', time: ev.target.value },
                  }))
                }
                aria-label={`Ώρα για ${dayName}`}
              />
              <div className="flex gap-1.5">
                <input
                  className="pp-input !min-h-9 !py-1"
                  value={drafts[day]?.text ?? ''}
                  maxLength={80}
                  onChange={(ev) =>
                    setDrafts((prev) => ({
                      ...prev,
                      [day]: { time: prev[day]?.time ?? '', text: ev.target.value },
                    }))
                  }
                  placeholder="Μάθημα"
                  aria-label={`Μάθημα για ${dayName}`}
                />
                <button
                  type="submit"
                  className="pp-btn !min-h-9 shrink-0 !px-2"
                  aria-label={`Προσθήκη για ${dayName}`}
                >
                  <Plus className="h-4 w-4" aria-hidden />
                </button>
              </div>
            </form>
          </div>
        ))}
      </div>
    </Card>
  );
};

const ExamsCard: React.FC = () => {
  const { pan, setPan } = usePlanner();
  const [form, setForm] = useState({ date: '', subject: '', title: '', score: '', max: '20' });

  const add = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.subject.trim()) return;
    const max = Number(form.max) > 0 ? Number(form.max) : 20;
    const scoreNum =
      form.score.trim() === ''
        ? null
        : Math.max(0, Math.min(max, Number(form.score.replace(',', '.'))));
    const exam: ExamScore = {
      id: newId(),
      date: form.date,
      subject: form.subject.trim(),
      title: form.title.trim(),
      score: scoreNum === null || Number.isNaN(scoreNum) ? null : scoreNum,
      max,
    };
    setPan((p) => ({
      ...p,
      exams: [...p.exams, exam].sort((a, b) => (a.date || '9').localeCompare(b.date || '9')),
    }));
    setForm((f) => ({ ...f, title: '', score: '' }));
  };

  const graded = pan.exams.filter((x) => x.score !== null && x.max > 0);
  const bySubject = useMemo(() => {
    const map: Record<string, number[]> = {};
    for (const x of graded) (map[x.subject] ??= []).push(((x.score as number) / x.max) * 100);
    return Object.entries(map).map(([subject, list]) => ({
      subject,
      avg: Math.round(list.reduce((s, v) => s + v, 0) / list.length),
      count: list.length,
    }));
  }, [graded]);

  return (
    <Card
      title="Διαγωνίσματα και βαθμολογίες"
      icon={<GraduationCap className="h-5 w-5 text-[color:var(--pp-pink-3)]" aria-hidden />}
      id="pp-exams"
    >
      <form onSubmit={add} className="grid grid-cols-2 gap-2 sm:grid-cols-12">
        <div className="col-span-2 sm:col-span-3">
          <FieldLabel htmlFor="pp-exam-date">Ημερομηνία</FieldLabel>
          <input
            id="pp-exam-date"
            type="date"
            min={MIN_DATE}
            max={MAX_DATE}
            className="pp-input"
            value={form.date}
            onChange={(e) => setForm({ ...form, date: e.target.value })}
          />
        </div>
        <div className="col-span-2 sm:col-span-3">
          <FieldLabel htmlFor="pp-exam-subject">Μάθημα</FieldLabel>
          <input
            id="pp-exam-subject"
            className="pp-input"
            list="pp-exam-subjects"
            value={form.subject}
            maxLength={60}
            onChange={(e) => setForm({ ...form, subject: e.target.value })}
          />
          <datalist id="pp-exam-subjects">
            {pan.subjects.map((s) => (
              <option key={s.id} value={s.name} />
            ))}
          </datalist>
        </div>
        <div className="col-span-2 sm:col-span-3">
          <FieldLabel htmlFor="pp-exam-title">Περιγραφή</FieldLabel>
          <input
            id="pp-exam-title"
            className="pp-input"
            value={form.title}
            maxLength={80}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            placeholder="π.χ. Διαγώνισμα 3"
          />
        </div>
        <div className="sm:col-span-1">
          <FieldLabel htmlFor="pp-exam-score">Βαθμός</FieldLabel>
          <input
            id="pp-exam-score"
            inputMode="decimal"
            className="pp-input"
            value={form.score}
            onChange={(e) => setForm({ ...form, score: e.target.value })}
          />
        </div>
        <div className="sm:col-span-1">
          <FieldLabel htmlFor="pp-exam-max">Με άριστα</FieldLabel>
          <input
            id="pp-exam-max"
            type="number"
            min={1}
            className="pp-input"
            value={form.max}
            onChange={(e) => setForm({ ...form, max: e.target.value })}
          />
        </div>
        <div className="col-span-2 flex items-end sm:col-span-1">
          <button
            type="submit"
            className="pp-btn w-full"
            disabled={!form.subject.trim()}
            aria-label="Προσθήκη διαγωνίσματος"
          >
            <Plus className="h-4 w-4" aria-hidden />
          </button>
        </div>
      </form>

      {bySubject.length > 0 && (
        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
          {bySubject.map((s) => (
            <ProgressBar
              key={s.subject}
              label={`${s.subject}: μέσος όρος (${s.count})`}
              value={s.avg}
              max={100}
              showNumbers={false}
            />
          ))}
        </div>
      )}

      {graded.length > 1 && (
        <div className="mt-5">
          <p className="mb-2 text-xs font-black uppercase tracking-wide text-[color:var(--pp-muted)]">
            Πορεία βαθμών
          </p>
          <div
            className="flex h-28 items-end gap-1.5 overflow-x-auto border-b-2 border-[color:var(--pp-ink)] pb-0.5"
            aria-hidden
          >
            {graded.map((x) => {
              const pct = Math.round(((x.score as number) / x.max) * 100);
              return (
                <div
                  key={x.id}
                  className="flex min-w-[1.6rem] max-w-[3rem] flex-1 flex-col items-center justify-end gap-0.5"
                  title={`${x.subject}: ${pct}%`}
                >
                  <span className="pp-digits text-[10px] font-black">{pct}</span>
                  <div
                    className="w-full"
                    style={{
                      height: `${Math.max(4, pct * 0.8)}px`,
                      background: pct >= 90 ? '#ec4899' : pct >= 70 ? '#fda8a9' : '#feabab',
                    }}
                  />
                </div>
              );
            })}
          </div>
        </div>
      )}

      {pan.exams.length === 0 ? (
        <p className="mt-4 text-sm text-[color:var(--pp-muted)]">
          Κατέγραψε κάθε διαγώνισμα για να βλέπεις πώς ανεβαίνεις.
        </p>
      ) : (
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[28rem] text-left text-sm">
            <thead>
              <tr className="text-xs font-black uppercase text-[color:var(--pp-muted)]">
                <th className="py-1 pr-2">Ημ/νία</th>
                <th className="py-1 pr-2">Μάθημα</th>
                <th className="py-1 pr-2">Περιγραφή</th>
                <th className="py-1 pr-2 text-right">Βαθμός</th>
                <th className="py-1" />
              </tr>
            </thead>
            <tbody>
              {pan.exams.map((x) => (
                <tr key={x.id} className="border-t border-[color:var(--pp-pink-1)]/70">
                  <td className="pp-digits py-1.5 pr-2">
                    {x.date ? x.date.split('-').reverse().join('/') : '-'}
                  </td>
                  <td className="py-1.5 pr-2 font-bold">{x.subject}</td>
                  <td className="py-1.5 pr-2">{x.title || '-'}</td>
                  <td className="pp-digits py-1.5 pr-2 text-right font-black text-[color:var(--pp-pink-3)]">
                    {x.score === null ? '-' : `${x.score}/${x.max}`}
                  </td>
                  <td className="py-1.5 text-right">
                    <button
                      type="button"
                      className="p-1 text-[color:var(--pp-muted)] hover:text-[color:var(--pp-pink-3)]"
                      onClick={() =>
                        setPan((p) => ({ ...p, exams: p.exams.filter((e) => e.id !== x.id) }))
                      }
                      aria-label={`Διαγραφή ${x.subject} ${x.title}`}
                    >
                      <Trash2 className="h-4 w-4" aria-hidden />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
};

function RevisionList({
  title,
  items,
  onChange,
}: {
  title: string;
  items: RevisionItem[];
  onChange: (items: RevisionItem[]) => void;
}) {
  const [form, setForm] = useState({ day: '', subject: '', chapters: '' });

  const add = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.subject.trim() && !form.chapters.trim()) return;
    onChange([
      ...items,
      {
        id: newId(),
        day: form.day.trim(),
        subject: form.subject.trim(),
        chapters: form.chapters.trim(),
        done: false,
      },
    ]);
    setForm({ day: form.day, subject: '', chapters: '' });
  };

  return (
    <div>
      <p className="mb-2 text-sm font-black">{title}</p>
      <form onSubmit={add} className="mb-3 grid grid-cols-1 gap-2 sm:grid-cols-4">
        <input
          className="pp-input"
          value={form.day}
          maxLength={40}
          placeholder="Ημέρα"
          aria-label={`Ημέρα ${title}`}
          onChange={(e) => setForm({ ...form, day: e.target.value })}
        />
        <input
          className="pp-input"
          value={form.subject}
          maxLength={60}
          placeholder="Μάθημα"
          aria-label={`Μάθημα ${title}`}
          onChange={(e) => setForm({ ...form, subject: e.target.value })}
        />
        <input
          className="pp-input"
          value={form.chapters}
          maxLength={120}
          placeholder="Κεφάλαια"
          aria-label={`Κεφάλαια ${title}`}
          onChange={(e) => setForm({ ...form, chapters: e.target.value })}
        />
        <button
          type="submit"
          className="pp-btn"
          disabled={!form.subject.trim() && !form.chapters.trim()}
          aria-label={`Προσθήκη ${title}`}
        >
          <Plus className="h-4 w-4" aria-hidden />
        </button>
      </form>
      <ul className="space-y-2">
        {items.map((item) => (
          <li key={item.id} className="flex items-start gap-2 text-sm">
            <input
              type="checkbox"
              className="pp-check mt-0.5"
              checked={item.done}
              aria-label={`Ολοκληρώθηκε: ${item.subject} ${item.chapters}`}
              onChange={() =>
                onChange(items.map((x) => (x.id === item.id ? { ...x, done: !x.done } : x)))
              }
            />
            <span
              className={`flex-1 ${item.done ? 'text-[color:var(--pp-muted)] line-through' : ''}`}
            >
              {[item.day, item.subject, item.chapters].filter(Boolean).join(' · ')}
            </span>
            <button
              type="button"
              className="p-1 text-[color:var(--pp-muted)] hover:text-[color:var(--pp-pink-3)]"
              aria-label="Διαγραφή επανάληψης"
              onClick={() => onChange(items.filter((x) => x.id !== item.id))}
            >
              <Trash2 className="h-4 w-4" aria-hidden />
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

const RevisionsCard: React.FC = () => {
  const { pan, setPan } = usePlanner();
  return (
    <Card title="Επαναλήψεις" emoji="🔁" id="pp-revisions">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <RevisionList
          title="Χριστούγεννα"
          items={pan.revisions.christmas}
          onChange={(christmas) =>
            setPan((p) => ({ ...p, revisions: { ...p.revisions, christmas } }))
          }
        />
        <RevisionList
          title="Πάσχα"
          items={pan.revisions.easter}
          onChange={(easter) => setPan((p) => ({ ...p, revisions: { ...p.revisions, easter } }))}
        />
      </div>
    </Card>
  );
};

const RemindersCard: React.FC = () => {
  const { pan, setPan, realToday } = usePlanner();
  const [date, setDate] = useState('');
  const [text, setText] = useState('');
  const sorted = [...pan.reminders].sort(
    (a, b) => Number(a.done) - Number(b.done) || a.date.localeCompare(b.date)
  );

  return (
    <Card
      title="Reminders"
      icon={<BellRing className="h-5 w-5 text-[color:var(--pp-pink-3)]" aria-hidden />}
      id="pp-reminders"
    >
      <form
        className="grid grid-cols-1 gap-2 sm:grid-cols-[10rem_1fr_auto]"
        onSubmit={(e) => {
          e.preventDefault();
          if (!date || !text.trim()) return;
          setPan((p) => ({
            ...p,
            reminders: [...p.reminders, { id: newId(), date, text: text.trim(), done: false }],
          }));
          setText('');
        }}
      >
        <input
          type="date"
          min={MIN_DATE}
          max={MAX_DATE}
          className="pp-input"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          aria-label="Ημερομηνία υπενθύμισης"
        />
        <input
          className="pp-input"
          value={text}
          maxLength={120}
          onChange={(e) => setText(e.target.value)}
          placeholder="π.χ. Δήλωση μαθημάτων, επανάληψη ύλης"
          aria-label="Κείμενο υπενθύμισης"
        />
        <button
          type="submit"
          className="pp-btn"
          disabled={!date || !text.trim()}
          aria-label="Προσθήκη υπενθύμισης"
        >
          <Plus className="h-4 w-4" aria-hidden />
        </button>
      </form>
      {sorted.length === 0 ? (
        <p className="mt-3 text-sm text-[color:var(--pp-muted)]">
          Οι υπενθυμίσεις εμφανίζονται και στο ημερολόγιο του μήνα, για να μη σου ξεφεύγει τίποτα.
        </p>
      ) : (
        <ul className="mt-3 space-y-1.5">
          {sorted.map((r) => {
            const overdue = !r.done && r.date < realToday;
            return (
              <li key={r.id} className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  className="pp-check"
                  checked={r.done}
                  onChange={() =>
                    setPan((p) => ({
                      ...p,
                      reminders: p.reminders.map((x) =>
                        x.id === r.id ? { ...x, done: !x.done } : x
                      ),
                    }))
                  }
                  aria-label={`Ολοκληρώθηκε: ${r.text}`}
                />
                <span
                  className={`pp-digits shrink-0 font-black ${overdue ? 'text-red-500' : 'text-[color:var(--pp-pink-3)]'}`}
                >
                  {r.date.split('-').reverse().slice(0, 2).join('/')}
                </span>
                <span
                  className={`flex-1 ${r.done ? 'line-through opacity-60' : ''}`}
                  title={formatDateKey(r.date, true)}
                >
                  {r.text}
                  {overdue && <span className="ml-1 text-xs font-bold text-red-500">(πέρασε)</span>}
                </span>
                <button
                  type="button"
                  className="p-1 text-[color:var(--pp-muted)] hover:text-[color:var(--pp-pink-3)]"
                  onClick={() =>
                    setPan((p) => ({ ...p, reminders: p.reminders.filter((x) => x.id !== r.id) }))
                  }
                  aria-label={`Διαγραφή: ${r.text}`}
                >
                  <Trash2 className="h-4 w-4" aria-hidden />
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
};

const PanelliniesView: React.FC = () => {
  const { pan, setPan } = usePlanner();
  return (
    <div className="space-y-6">
      <Countdown />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <SubjectsCard />
        <Card title="Study goals" emoji="🎯" id="pp-pan-goals">
          <CheckList
            label="Στόχοι μελέτης"
            items={pan.goals}
            onChange={(goals) => setPan((p) => ({ ...p, goals }))}
            placeholder="π.χ. Να λύνω ένα θέμα Δ κάθε εβδομάδα"
            emptyText="Βάλε τους μεγάλους στόχους της χρονιάς. Κάθε ολοκλήρωση δίνει 20 XP."
          />
        </Card>
      </div>
      <WeeklySchedule />
      <ClassTimetableCard />
      <RevisionsCard />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card title="Checklist εξετάσεων" emoji="🎒" id="pp-checklist">
          <CheckList
            label="Checklist εξετάσεων"
            items={pan.checklist}
            onChange={(checklist) => setPan((p) => ({ ...p, checklist }))}
            placeholder="Πρόσθεσε κάτι στη λίστα"
          />
        </Card>
        <RemindersCard />
      </div>
      <ExamsCard />
    </div>
  );
};

export default PanelliniesView;
