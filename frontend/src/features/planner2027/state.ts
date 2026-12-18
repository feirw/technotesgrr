import {
  DEFAULT_HABITS,
  DEFAULT_PAN_CHECKLIST,
  DEFAULT_PAN_SUBJECTS,
  XP,
  type RewardId,
} from './data';
import { LESSONS, withCurrentLessons, type ProgressMap } from '@/data/syllabusLessons';

export const STORAGE_KEYS = {
  months: 'planner2027:months:v1',
  panellinies: 'planner2027:panellinies:v1',
  habits: 'planner2027:habits:v1',
} as const;

export function newId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID().slice(0, 12);
  }
  return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
}

export type CheckItem = { id: string; text: string; done: boolean };

export type PlannerEvent = { id: string; date: string; title: string };

export type StudyBlock = {
  id: string;
  date: string;
  subject: string;
  topic: string;
  minutes: number;
  done: boolean;
};

export type MonthData = {
  goals: CheckItem[];
  todos: CheckItem[];
  notes: string;
  events: PlannerEvent[];
  study: StudyBlock[];
};

export type MonthsState = { v: 1; months: Record<string, MonthData> };

export type ExamSubject = { id: string; name: string; date: string; time: string };

export type ExamScore = {
  id: string;
  date: string;
  subject: string;
  title: string;
  score: number | null;
  max: number;
};

export type ScheduleEntry = { id: string; time: string; text: string };

export type ClassTimetable = {
  school: Record<string, ScheduleEntry[]>;
  frontistirio: Record<string, ScheduleEntry[]>;
};

export type Reminder = { id: string; date: string; text: string; done: boolean };

export type RevisionItem = {
  id: string;
  day: string;
  subject: string;
  chapters: string;
  done: boolean;
};

export type RevisionsState = {
  christmas: RevisionItem[];
  easter: RevisionItem[];
};

export function defaultRevisions(): RevisionsState {
  return { christmas: [], easter: [] };
}

export type PanState = {
  v: 1;
  startDate: string;
  subjects: ExamSubject[];
  goals: CheckItem[];
  weekly: Record<string, ScheduleEntry[]>;
  timetable: ClassTimetable;
  /** subjectId → κεφάλαια (για μαθήματα εκτός Πληροφορικής). */
  syllabus: Record<string, CheckItem[]>;
  exams: ExamScore[];
  checklist: CheckItem[];
  reminders: Reminder[];
  revisions: RevisionsState;
};

export type Habit = { id: string; name: string; color: string };

export type HabitsState = {
  v: 1;
  habits: Habit[];
  /** habitId → { 'YYYY-MM-DD': true } */
  log: Record<string, Record<string, boolean>>;
  daily: Record<string, CheckItem[]>;
  /** Δείκτης εβδομάδας (1..53) → στόχοι. */
  weekly: Record<string, CheckItem[]>;
  cat: { name: string; equipped: RewardId[]; seen: string[] };
};

export function emptyMonth(): MonthData {
  return { goals: [], todos: [], notes: '', events: [], study: [] };
}

export const DEFAULT_MONTHS: MonthsState = { v: 1, months: {} };

export function defaultPanState(): PanState {
  return {
    v: 1,
    startDate: '',
    subjects: DEFAULT_PAN_SUBJECTS.map((name) => ({ id: newId(), name, date: '', time: '' })),
    goals: [],
    weekly: {},
    timetable: { school: {}, frontistirio: {} },
    syllabus: {},
    exams: [],
    checklist: DEFAULT_PAN_CHECKLIST.map((text) => ({ id: newId(), text, done: false })),
    reminders: [],
    revisions: defaultRevisions(),
  };
}

export function defaultHabitsState(): HabitsState {
  return {
    v: 1,
    habits: DEFAULT_HABITS.map((h) => ({ id: newId(), ...h })),
    log: {},
    daily: {},
    weekly: {},
    cat: { name: 'Πίξελ', equipped: [], seen: [] },
  };
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function arr<T>(value: unknown): T[] {
  return Array.isArray(value) ? (value as T[]) : [];
}

function rec<T>(value: unknown): Record<string, T> {
  return isObject(value) ? (value as Record<string, T>) : {};
}

/** Κάνει ασφαλή ανάγνωση αποθηκευμένων δεδομένων (από τη συσκευή ή τον λογαριασμό). */
export function normalizeMonths(raw: unknown): MonthsState {
  if (!isObject(raw)) return DEFAULT_MONTHS;
  const months: Record<string, MonthData> = {};
  for (const [key, value] of Object.entries(rec<unknown>(raw.months))) {
    const m = rec<unknown>(value);
    months[key] = {
      goals: arr(m.goals),
      todos: arr(m.todos),
      notes: typeof m.notes === 'string' ? m.notes : '',
      events: arr(m.events),
      study: arr(m.study),
    };
  }
  return { v: 1, months };
}

function normalizeRevisions(raw: unknown, agenda: unknown): RevisionsState {
  const source = isObject(raw) ? raw : isObject(agenda) ? agenda : null;
  if (!source) return defaultRevisions();
  return {
    christmas: arr(source.christmas),
    easter: arr(source.easter),
  };
}

export function normalizePan(raw: unknown): PanState {
  const base = defaultPanState();
  if (!isObject(raw)) return base;
  return {
    v: 1,
    startDate: typeof raw.startDate === 'string' ? raw.startDate : '',
    subjects: Array.isArray(raw.subjects) ? arr(raw.subjects) : base.subjects,
    goals: arr(raw.goals),
    weekly: rec(raw.weekly),
    timetable: {
      school: rec(rec<unknown>(raw.timetable).school),
      frontistirio: rec(rec<unknown>(raw.timetable).frontistirio),
    },
    syllabus: rec(raw.syllabus),
    exams: arr(raw.exams),
    checklist: Array.isArray(raw.checklist) ? arr(raw.checklist) : base.checklist,
    reminders: arr(raw.reminders),
    revisions: normalizeRevisions(raw.revisions, raw.agenda),
  };
}

export function normalizeHabits(raw: unknown): HabitsState {
  const base = defaultHabitsState();
  if (!isObject(raw)) return base;
  const cat = rec<unknown>(raw.cat);
  return {
    v: 1,
    habits: Array.isArray(raw.habits) ? arr(raw.habits) : base.habits,
    log: rec(raw.log),
    daily: rec(raw.daily),
    weekly: rec(raw.weekly),
    cat: {
      name: typeof cat.name === 'string' && cat.name.trim() ? cat.name : base.cat.name,
      equipped: arr<RewardId>(cat.equipped),
      seen: arr<string>(cat.seen),
    },
  };
}

export type PlannerStats = {
  xp: number;
  dailyDone: number;
  todosDone: number;
  monthGoalsDone: number;
  weekGoalsDone: number;
  habitChecks: number;
  studyDone: number;
  studyMinutes: number;
  lessonsDone: number;
  lessonsTotal: number;
  customChaptersDone: number;
  customChaptersTotal: number;
  panGoalsDone: number;
  examsRecorded: number;
  bestExamPercent: number | null;
  checklistDone: number;
  checklistTotal: number;
  bestHabitStreak: number;
  completedMonths: number;
  completedWeeks: number;
  tasksDone: number;
};

const countDone = (items: { done: boolean }[]) => items.filter((i) => i.done).length;

/** Μεγαλύτερο σερί συνεχόμενων ημερών για ένα habit. */
export function longestStreak(log: Record<string, boolean>): number {
  const days = Object.keys(log)
    .filter((k) => log[k])
    .sort();
  let best = 0;
  let run = 0;
  let prev: number | null = null;
  for (const key of days) {
    const t = Date.parse(`${key}T00:00:00Z`);
    run = prev !== null && t - prev === 86_400_000 ? run + 1 : 1;
    best = Math.max(best, run);
    prev = t;
  }
  return best;
}

export function computeStats(
  months: MonthsState,
  pan: PanState,
  habits: HabitsState,
  syllabus: ProgressMap
): PlannerStats {
  let dailyDone = 0;
  let todosDone = 0;
  let monthGoalsDone = 0;
  let weekGoalsDone = 0;
  let studyDone = 0;
  let studyMinutes = 0;
  let completedMonths = 0;
  let completedWeeks = 0;

  for (const m of Object.values(months.months)) {
    todosDone += countDone(m.todos);
    const goalsDone = countDone(m.goals);
    monthGoalsDone += goalsDone;
    if (m.goals.length > 0 && goalsDone === m.goals.length) completedMonths += 1;
    for (const block of m.study) {
      if (block.done) {
        studyDone += 1;
        studyMinutes += Number(block.minutes) || 0;
      }
    }
  }
  for (const items of Object.values(habits.daily)) dailyDone += countDone(items);
  for (const items of Object.values(habits.weekly)) {
    const done = countDone(items);
    weekGoalsDone += done;
    if (items.length > 0 && done === items.length) completedWeeks += 1;
  }

  const habitIds = new Set(habits.habits.map((h) => h.id));
  let habitChecks = 0;
  let bestHabitStreak = 0;
  for (const [id, log] of Object.entries(habits.log)) {
    if (!habitIds.has(id)) continue;
    habitChecks += Object.values(log).filter(Boolean).length;
    bestHabitStreak = Math.max(bestHabitStreak, longestStreak(log));
  }

  const progress = withCurrentLessons(syllabus);
  const lessonsDone = LESSONS.filter((l) => progress[l.id]).length;
  let customChaptersDone = 0;
  let customChaptersTotal = 0;
  const subjectIds = new Set(pan.subjects.map((s) => s.id));
  for (const [subjectId, chapters] of Object.entries(pan.syllabus)) {
    if (!subjectIds.has(subjectId)) continue;
    customChaptersDone += countDone(chapters);
    customChaptersTotal += chapters.length;
  }

  const panGoalsDone = countDone(pan.goals);
  const graded = pan.exams.filter((e) => e.score !== null && e.max > 0);
  const bestExamPercent = graded.length
    ? Math.max(...graded.map((e) => Math.round(((e.score as number) / e.max) * 100)))
    : null;
  const checklistDone = countDone(pan.checklist);

  const xp =
    dailyDone * XP.dailyTask +
    todosDone * XP.todo +
    monthGoalsDone * XP.monthGoal +
    weekGoalsDone * XP.weekGoal +
    habitChecks * XP.habitCheck +
    studyDone * XP.studyBlock +
    (lessonsDone + customChaptersDone) * XP.lesson +
    panGoalsDone * XP.panGoal +
    graded.length * XP.exam +
    checklistDone * XP.checklist;

  return {
    xp,
    dailyDone,
    todosDone,
    monthGoalsDone,
    weekGoalsDone,
    habitChecks,
    studyDone,
    studyMinutes,
    lessonsDone,
    lessonsTotal: LESSONS.length,
    customChaptersDone,
    customChaptersTotal,
    panGoalsDone,
    examsRecorded: graded.length,
    bestExamPercent,
    checklistDone,
    checklistTotal: pan.checklist.length,
    bestHabitStreak,
    completedMonths,
    completedWeeks,
    tasksDone: dailyDone + todosDone,
  };
}

export type Achievement = {
  id: string;
  title: string;
  description: string;
  emoji: string;
  unlocked: boolean;
};

export function computeAchievements(s: PlannerStats): Achievement[] {
  const syllabusPct = s.lessonsTotal ? s.lessonsDone / s.lessonsTotal : 0;
  return [
    {
      id: 'first-step',
      emoji: '🐾',
      title: 'Πρώτο βήμα',
      description: 'Τσέκαρε το πρώτο σου βήμα στο planner.',
      unlocked: s.xp > 0,
    },
    {
      id: 'tasks-25',
      emoji: '📝',
      title: 'Μηχανή των tasks',
      description: '25 ολοκληρωμένα tasks.',
      unlocked: s.tasksDone >= 25,
    },
    {
      id: 'tasks-100',
      emoji: '💯',
      title: 'Εκατοστάρα',
      description: '100 ολοκληρωμένα tasks.',
      unlocked: s.tasksDone >= 100,
    },
    {
      id: 'habit-7',
      emoji: '🔥',
      title: 'Σερί 7 ημερών',
      description: 'Ένα habit για 7 συνεχόμενες ημέρες.',
      unlocked: s.bestHabitStreak >= 7,
    },
    {
      id: 'habit-30',
      emoji: '🌈',
      title: 'Σερί 30 ημερών',
      description: 'Ένα habit για 30 συνεχόμενες ημέρες.',
      unlocked: s.bestHabitStreak >= 30,
    },
    {
      id: 'week',
      emoji: '⭐',
      title: 'Τέλεια εβδομάδα',
      description: 'Όλοι οι στόχοι μιας εβδομάδας ολοκληρώθηκαν.',
      unlocked: s.completedWeeks >= 1,
    },
    {
      id: 'month',
      emoji: '🌙',
      title: 'Τέλειος μήνας',
      description: 'Όλοι οι στόχοι ενός μήνα ολοκληρώθηκαν.',
      unlocked: s.completedMonths >= 1,
    },
    {
      id: 'study-10h',
      emoji: '📚',
      title: '10 ώρες μελέτης',
      description: '600 λεπτά σε ολοκληρωμένα study blocks.',
      unlocked: s.studyMinutes >= 600,
    },
    {
      id: 'syllabus-50',
      emoji: '🗺️',
      title: 'Μισή ύλη',
      description: 'Το 50% της ύλης Πληροφορικής.',
      unlocked: syllabusPct >= 0.5,
    },
    {
      id: 'syllabus-100',
      emoji: '🏆',
      title: 'Όλη η ύλη',
      description: 'Ολοκλήρωσες όλη την ύλη Πληροφορικής.',
      unlocked: syllabusPct >= 1,
    },
    {
      id: 'first-exam',
      emoji: '✏️',
      title: 'Πρώτο διαγώνισμα',
      description: 'Κατέγραψε τον πρώτο σου βαθμό.',
      unlocked: s.examsRecorded >= 1,
    },
    {
      id: 'exam-90',
      emoji: '💎',
      title: 'Πάνω από 90%',
      description: 'Διαγώνισμα με βαθμό 90% και πάνω.',
      unlocked: (s.bestExamPercent ?? 0) >= 90,
    },
    {
      id: 'ready',
      emoji: '🎒',
      title: 'Έτοιμη τσάντα',
      description: 'Όλη η checklist των Πανελληνίων τσεκαρισμένη.',
      unlocked: s.checklistTotal > 0 && s.checklistDone === s.checklistTotal,
    },
  ];
}

export function levelFromXp(xp: number): { level: number; current: number; next: number } {
  const step = 100;
  const level = Math.floor(xp / step) + 1;
  return { level, current: xp % step, next: step };
}
