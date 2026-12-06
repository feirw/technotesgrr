import { describe, expect, test } from 'bun:test';
import {
  applyDayRollover,
  createFreshState,
  daysBetween,
  formatCountdown,
  getDayKey,
  liveRunMs,
  liveTodayMs,
  migrateTimerState,
  pause,
  resetDay,
  resetRun,
  start,
  tick,
} from './studyTimer';

describe('getDayKey', () => {
  test('uses local calendar date, not UTC', () => {
    const local = new Date(2026, 9, 6, 23, 30, 0);
    expect(getDayKey(local)).toBe('2026-10-06');
  });
});

describe('daysBetween', () => {
  test('counts calendar days', () => {
    expect(daysBetween('2026-10-05', '2026-10-06')).toBe(1);
    expect(daysBetween('2026-10-01', '2026-10-04')).toBe(3);
  });
});

describe('migrateTimerState', () => {
  test('keeps studied time from an older pomodoro state and starts the clock at zero', () => {
    const now = new Date('2026-10-06T12:00:00');
    const state = migrateTimerState(
      {
        version: 2,
        focusElapsedMs: 45 * 60_000,
        isRunning: true,
        endsAt: now.getTime() + 10_000,
        phase: 'focus',
        remainingMs: 25 * 60_000,
        dailyGoalMin: 90,
        sessionsToday: 3,
        lastDayKey: '2026-10-06',
        streakDays: 2,
        lastCompletedDate: '2026-10-06',
      },
      now,
    );
    expect(state.version).toBe(3);
    expect(state.todayMs).toBe(45 * 60_000);
    expect(state.runMs).toBe(0);
    expect(state.isRunning).toBe(false);
    expect(state.startedAt).toBeNull();
    expect(state.dailyGoalMin).toBe(90);
  });

  test('clamps an invalid daily goal', () => {
    const state = migrateTimerState({ dailyGoalMin: -5 });
    expect(state.dailyGoalMin).toBe(10);
  });
});

describe('applyDayRollover', () => {
  test('resets the clock at local midnight and keeps a consecutive streak', () => {
    const yesterday = createFreshState(new Date(2026, 9, 5, 22, 0, 0));
    yesterday.todayMs = 80 * 60_000;
    yesterday.runMs = 5 * 60_000;
    yesterday.lastCompletedDate = '2026-10-05';
    yesterday.streakDays = 4;
    yesterday.isRunning = true;
    yesterday.startedAt = Date.now();

    const next = applyDayRollover(yesterday, new Date(2026, 9, 6, 0, 5, 0));
    expect(next.lastDayKey).toBe('2026-10-06');
    expect(next.todayMs).toBe(0);
    expect(next.runMs).toBe(0);
    expect(next.isRunning).toBe(false);
    expect(next.streakDays).toBe(4);
  });

  test('breaks streak after a missed day', () => {
    const state = createFreshState(new Date(2026, 9, 4, 12, 0, 0));
    state.lastCompletedDate = '2026-10-04';
    state.streakDays = 3;
    const next = applyDayRollover(state, new Date(2026, 9, 6, 12, 0, 0));
    expect(next.streakDays).toBe(0);
  });
});

describe('stopwatch', () => {
  test('starts at zero and counts up', () => {
    const now = new Date('2026-10-06T12:00:00');
    const state = start(createFreshState(now), now);
    expect(liveRunMs(state, now.getTime())).toBe(0);
    expect(formatCountdown(liveRunMs(state, now.getTime() + 5_000))).toBe('00:05');
    expect(liveTodayMs(state, now.getTime() + 5_000)).toBe(5_000);
  });

  test('pause freezes the clock and keeps the time in today', () => {
    const now = new Date('2026-10-06T12:00:00');
    const running = start(createFreshState(now), now);
    const later = new Date(now.getTime() + 10_000);
    const paused = pause(running, later);
    expect(paused.isRunning).toBe(false);
    expect(paused.startedAt).toBeNull();
    expect(paused.runMs).toBe(10_000);
    expect(paused.todayMs).toBe(10_000);
    expect(liveRunMs(paused, later.getTime() + 20_000)).toBe(10_000);
  });

  test('resume continues from the paused time', () => {
    const now = new Date('2026-10-06T12:00:00');
    const paused = pause(start(createFreshState(now), now), new Date(now.getTime() + 10_000));
    const again = start(paused, new Date(now.getTime() + 15_000));
    expect(liveRunMs(again, now.getTime() + 20_000)).toBe(15_000);
  });

  test('reset clears the clock and keeps today', () => {
    const now = new Date('2026-10-06T12:00:00');
    const running = start(createFreshState(now), now);
    const reset = resetRun(running, new Date(now.getTime() + 12_000));
    expect(reset.runMs).toBe(0);
    expect(reset.isRunning).toBe(false);
    expect(reset.todayMs).toBe(12_000);
  });

  test('tick does not stop a running timer', () => {
    const now = new Date('2026-10-06T12:00:00');
    const running = start(createFreshState(now), now);
    const next = tick(running, new Date(now.getTime() + 60_000));
    expect(next.isRunning).toBe(true);
    expect(liveRunMs(next, now.getTime() + 60_000)).toBe(60_000);
  });
});

describe('controls', () => {
  test('resetDay clears today and the clock but keeps streak metadata', () => {
    const now = new Date('2026-10-06T12:00:00');
    const state = createFreshState(now);
    state.todayMs = 20 * 60_000;
    state.runMs = 5_000;
    state.streakDays = 5;
    state.lastCompletedDate = '2026-10-05';
    const reset = resetDay(state, now);
    expect(reset.todayMs).toBe(0);
    expect(reset.runMs).toBe(0);
    expect(reset.streakDays).toBe(5);
  });
});

describe('formatCountdown', () => {
  test('mm:ss under an hour and hh:mm:ss above', () => {
    expect(formatCountdown(90_000)).toBe('01:30');
    expect(formatCountdown(3661_000)).toBe('01:01:01');
    expect(formatCountdown(-5)).toBe('00:00');
  });
});
