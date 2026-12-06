export const STUDY_TIMER_STORAGE_KEY = 'studyTimer:v1';
export const STUDY_TIMER_SCHEMA_VERSION = 3;

export interface StudyTimerState {
  version: typeof STUDY_TIMER_SCHEMA_VERSION;
  /** Χρόνος της τρέχουσας μέτρησης, χωρίς το ανοιχτό διάστημα. */
  runMs: number;
  /** Σημερινός χρόνος, χωρίς το ανοιχτό διάστημα. */
  todayMs: number;
  dailyGoalMin: number;
  lastDayKey: string;
  streakDays: number;
  lastCompletedDate: string | null;
  isRunning: boolean;
  startedAt: number | null;
}

const MIN_GOAL = 10;
const MAX_GOAL = 720;

export function getDayKey(now: Date = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function daysBetween(fromDayKey: string, toDayKey: string): number {
  const from = new Date(`${fromDayKey}T00:00:00`);
  const to = new Date(`${toDayKey}T00:00:00`);
  return Math.round((to.getTime() - from.getTime()) / 86400000);
}

export function clampInt(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, Math.round(value)));
}

export function createFreshState(now: Date = new Date()): StudyTimerState {
  return {
    version: STUDY_TIMER_SCHEMA_VERSION,
    runMs: 0,
    todayMs: 0,
    dailyGoalMin: 120,
    lastDayKey: getDayKey(now),
    streakDays: 0,
    lastCompletedDate: null,
    isRunning: false,
    startedAt: null,
  };
}

function openSegmentMs(state: StudyTimerState, nowMs: number): number {
  if (!state.isRunning || state.startedAt == null) return 0;
  return Math.max(0, nowMs - state.startedAt);
}

/** Το ρολόι της τρέχουσας μέτρησης. Στην έναρξη και μετά τον μηδενισμό είναι 0. */
export function liveRunMs(state: StudyTimerState, nowMs: number): number {
  return state.runMs + openSegmentMs(state, nowMs);
}

export function liveTodayMs(state: StudyTimerState, nowMs: number): number {
  return state.todayMs + openSegmentMs(state, nowMs);
}

function withRollover(state: StudyTimerState, now: Date): StudyTimerState {
  const today = getDayKey(now);
  if (state.lastDayKey === today) return state;

  const gap = state.lastCompletedDate ? daysBetween(state.lastCompletedDate, today) : Infinity;
  return {
    ...state,
    runMs: 0,
    todayMs: 0,
    isRunning: false,
    startedAt: null,
    lastDayKey: today,
    streakDays: gap > 1 ? 0 : state.streakDays,
  };
}

export function applyDayRollover(state: StudyTimerState, now: Date = new Date()): StudyTimerState {
  return withRollover(state, now);
}

function applyStreak(state: StudyTimerState, now: Date): StudyTimerState {
  const studiedMin = Math.floor(liveTodayMs(state, now.getTime()) / 60_000);
  if (studiedMin < state.dailyGoalMin) return state;
  const today = getDayKey(now);
  if (state.lastCompletedDate === today) return state;
  const gap = state.lastCompletedDate ? daysBetween(state.lastCompletedDate, today) : Infinity;
  const nextStreak = gap <= 1 ? state.streakDays + 1 : 1;
  return { ...state, streakDays: nextStreak, lastCompletedDate: today };
}

export function migrateTimerState(raw: unknown, now: Date = new Date()): StudyTimerState {
  const fresh = createFreshState(now);
  if (!raw || typeof raw !== 'object') return fresh;

  const input = raw as Record<string, unknown>;
  const todayMs =
    typeof input.todayMs === 'number'
      ? Math.max(0, input.todayMs)
      : typeof input.focusElapsedMs === 'number'
        ? Math.max(0, input.focusElapsedMs)
        : typeof input.elapsedMs === 'number'
          ? Math.max(0, input.elapsedMs)
          : 0;
  const runMs = typeof input.runMs === 'number' ? Math.max(0, input.runMs) : 0;
  const startedAt = typeof input.startedAt === 'number' ? input.startedAt : null;
  const isRunning = Boolean(input.isRunning) && startedAt != null && startedAt <= now.getTime();

  const migrated: StudyTimerState = {
    version: STUDY_TIMER_SCHEMA_VERSION,
    runMs,
    todayMs,
    dailyGoalMin: clampInt(
      typeof input.dailyGoalMin === 'number' ? input.dailyGoalMin : fresh.dailyGoalMin,
      MIN_GOAL,
      MAX_GOAL,
    ),
    lastDayKey: typeof input.lastDayKey === 'string' ? input.lastDayKey : getDayKey(now),
    streakDays: typeof input.streakDays === 'number' ? Math.max(0, input.streakDays) : 0,
    lastCompletedDate: typeof input.lastCompletedDate === 'string' ? input.lastCompletedDate : null,
    isRunning,
    startedAt: isRunning ? startedAt : null,
  };

  return applyStreak(withRollover(migrated, now), now);
}

export function tick(state: StudyTimerState, now: Date = new Date()): StudyTimerState {
  const rolled = withRollover(state, now);
  return applyStreak(rolled, now);
}

export function start(state: StudyTimerState, now: Date = new Date()): StudyTimerState {
  const rolled = withRollover(state, now);
  if (rolled.isRunning) return rolled;
  return applyStreak(
    { ...rolled, isRunning: true, startedAt: now.getTime() },
    now,
  );
}

function settle(state: StudyTimerState, now: Date): StudyTimerState {
  const rolled = withRollover(state, now);
  if (!rolled.isRunning || rolled.startedAt == null) return rolled;
  const delta = Math.max(0, now.getTime() - rolled.startedAt);
  return {
    ...rolled,
    runMs: rolled.runMs + delta,
    todayMs: rolled.todayMs + delta,
    isRunning: false,
    startedAt: null,
  };
}

export function pause(state: StudyTimerState, now: Date = new Date()): StudyTimerState {
  return applyStreak(settle(state, now), now);
}

export function toggleRunning(state: StudyTimerState, now: Date = new Date()): StudyTimerState {
  return state.isRunning ? pause(state, now) : start(state, now);
}

/** Μηδενίζει το ρολόι. Ο χρόνος που είχε μετρήσει μένει στη σημερινή σύνοψη. */
export function resetRun(state: StudyTimerState, now: Date = new Date()): StudyTimerState {
  const settled = settle(state, now);
  return { ...settled, runMs: 0 };
}

export function resetDay(state: StudyTimerState, now: Date = new Date()): StudyTimerState {
  const rolled = withRollover(state, now);
  return {
    ...rolled,
    runMs: 0,
    todayMs: 0,
    isRunning: false,
    startedAt: null,
  };
}

export function setDailyGoal(state: StudyTimerState, minutes: number, now: Date = new Date()): StudyTimerState {
  const rolled = withRollover(state, now);
  return applyStreak({ ...rolled, dailyGoalMin: clampInt(minutes, MIN_GOAL, MAX_GOAL) }, now);
}

export function formatCountdown(ms: number): string {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const hh = Math.floor(totalSeconds / 3600);
  const mm = Math.floor((totalSeconds % 3600) / 60);
  const ss = totalSeconds % 60;
  if (hh > 0) {
    return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}`;
  }
  return `${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}`;
}

export function formatElapsed(ms: number): string {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const hh = String(Math.floor(totalSeconds / 3600)).padStart(2, '0');
  const mm = String(Math.floor((totalSeconds % 3600) / 60)).padStart(2, '0');
  const ss = String(totalSeconds % 60).padStart(2, '0');
  return `${hh}:${mm}:${ss}`;
}

export function dailyGoalProgress(state: StudyTimerState, nowMs: number = Date.now()): number {
  const studiedMin = Math.floor(liveTodayMs(state, nowMs) / 60_000);
  return Math.min(100, Math.round((studiedMin / Math.max(state.dailyGoalMin, 1)) * 100));
}
