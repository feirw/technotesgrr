import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import {
  fetchUserProgress,
  readProgressLocal,
  saveUserProgress,
  writeProgressLocal,
} from '@/lib/progressSync';
import {
  STUDY_TIMER_STORAGE_KEY,
  dailyGoalProgress,
  formatCountdown,
  formatElapsed,
  liveRunMs,
  liveTodayMs,
  migrateTimerState,
  resetDay,
  resetRun,
  setDailyGoal,
  tick,
  toggleRunning,
  type StudyTimerState,
} from '@/utils/studyTimer';

const TITLE_BASE = 'Χρονόμετρο Μελέτης | Technotes';

function readStored(userId: string | null): StudyTimerState {
  return migrateTimerState(readProgressLocal(userId, STUDY_TIMER_STORAGE_KEY, null));
}

export function useStudyTimer() {
  const { user } = useAuth();
  const userId = user?.id ?? null;
  const [state, setState] = useState<StudyTimerState>(() => readStored(userId));
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [liveMessage, setLiveMessage] = useState('');
  const [progressReady, setProgressReady] = useState(false);
  const skipNextPushRef = useRef(false);
  const originalTitleRef = useRef<string | null>(null);

  const announce = (message: string) => setLiveMessage(message);

  useEffect(() => {
    const id = window.setInterval(() => {
      const now = new Date();
      setNowMs(now.getTime());
      setState((prev) => {
        const next = tick(prev, now);
        return next === prev ? prev : next;
      });
    }, 250);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    const onVis = () => {
      const now = new Date();
      setNowMs(now.getTime());
      setState((prev) => tick(prev, now));
    };
    document.addEventListener('visibilitychange', onVis);
    window.addEventListener('focus', onVis);
    return () => {
      document.removeEventListener('visibilitychange', onVis);
      window.removeEventListener('focus', onVis);
    };
  }, []);

  useEffect(() => {
    const storageKey = userId
      ? `tn-progress:${userId}:${STUDY_TIMER_STORAGE_KEY}`
      : STUDY_TIMER_STORAGE_KEY;
    const onStorage = (event: StorageEvent) => {
      if (event.key !== storageKey || !event.newValue) return;
      try {
        skipNextPushRef.current = true;
        setState(migrateTimerState(JSON.parse(event.newValue)));
      } catch {
        // ignore malformed
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [userId]);

  useEffect(() => {
    if (!userId) {
      setProgressReady(false);
      setState(readStored(null));
      return;
    }
    setProgressReady(false);
    skipNextPushRef.current = true;
    const local = readStored(userId);
    setState(local);

    let cancelled = false;
    fetchUserProgress<unknown>(STUDY_TIMER_STORAGE_KEY)
      .then((remote) => {
        if (cancelled) return;
        if (remote == null) {
          void saveUserProgress(STUDY_TIMER_STORAGE_KEY, local).catch(() => {});
        } else {
          setState((current) => {
            if (current.isRunning && current.startedAt) return current;
            skipNextPushRef.current = true;
            return migrateTimerState(remote);
          });
        }
        setProgressReady(true);
      })
      .catch(() => {
        if (!cancelled) setProgressReady(true);
      });

    return () => {
      cancelled = true;
    };
  }, [userId]);

  useEffect(() => {
    writeProgressLocal(userId, STUDY_TIMER_STORAGE_KEY, state);

    if (skipNextPushRef.current) {
      skipNextPushRef.current = false;
      return;
    }
    if (!userId || !progressReady) return;

    const timer = window.setTimeout(() => {
      void saveUserProgress(STUDY_TIMER_STORAGE_KEY, state).catch(() => {});
    }, 800);
    return () => window.clearTimeout(timer);
  }, [state, userId, progressReady]);

  const elapsed = liveRunMs(state, nowMs);

  useEffect(() => {
    if (originalTitleRef.current == null) originalTitleRef.current = document.title;
    document.title = `${formatCountdown(elapsed)} · ${TITLE_BASE}`;
  }, [elapsed]);

  useEffect(() => {
    return () => {
      if (originalTitleRef.current) document.title = originalTitleRef.current;
      else document.title = TITLE_BASE;
    };
  }, []);

  const todayMs = liveTodayMs(state, nowMs);
  const goalProgress = dailyGoalProgress(state, nowMs);
  const studiedMin = Math.floor(todayMs / 60_000);
  const goalReached = goalProgress >= 100;

  const onStartPause = useCallback(() => {
    setState((prev) => {
      const next = toggleRunning(prev);
      announce(next.isRunning ? 'Έναρξη' : 'Παύση');
      return next;
    });
  }, []);

  const onReset = useCallback(() => {
    setState((prev) => {
      const next = resetRun(prev);
      announce('Το χρονόμετρο μηδενίστηκε.');
      return next;
    });
  }, []);

  const onResetDay = useCallback(() => {
    if (!window.confirm('Θέλεις να μηδενίσεις τον σημερινό χρόνο μελέτης;')) return;
    setState((prev) => {
      const next = resetDay(prev);
      announce('Ο σημερινός χρόνος μηδενίστηκε.');
      return next;
    });
  }, []);

  const onGoal = useCallback((minutes: number) => {
    setState((prev) => setDailyGoal(prev, minutes));
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const tag = target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target?.isContentEditable) {
        return;
      }
      if (event.key === ' ' || event.code === 'Space') {
        event.preventDefault();
        onStartPause();
        return;
      }
      if (event.key === 'r' || event.key === 'R') {
        event.preventDefault();
        onReset();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onStartPause, onReset]);

  const derived = useMemo(
    () => ({
      elapsed,
      countdown: formatCountdown(elapsed),
      todayElapsed: formatElapsed(todayMs),
      goalProgress,
      studiedMin,
      goalReached,
    }),
    [elapsed, todayMs, goalProgress, studiedMin, goalReached],
  );

  return {
    state,
    ...derived,
    liveMessage,
    onStartPause,
    onReset,
    onResetDay,
    onGoal,
  };
}
