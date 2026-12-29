import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { CalendarDays, CalendarRange, GraduationCap, Sprout, X } from 'lucide-react';
import { useSyncedStorage } from '@/utils/useSyncedStorage';
import { SYLLABUS_STORAGE_KEY, type ProgressMap } from '@/data/syllabusLessons';
import {
  MONTH_NAMES_SHORT,
  PLANNER_YEAR,
  clampToPlannerYear,
  parseDateKey,
  todayKey,
} from '@/features/planner2027/calendar';
import { REWARDS, type RewardId } from '@/features/planner2027/data';
import { PixelCat, PixelSprite } from '@/features/planner2027/PixelArt';
import { HEART, SPARKLE, STAR } from '@/features/planner2027/sprites';
import {
  DEFAULT_MONTHS,
  STORAGE_KEYS,
  computeAchievements,
  computeStats,
  defaultHabitsState,
  defaultPanState,
  levelFromXp,
  normalizeHabits,
  normalizeMonths,
  normalizePan,
  type HabitsState,
  type MonthsState,
  type PanState,
} from '@/features/planner2027/state';
import { PlannerContext, type PlannerContextValue } from '@/features/planner2027/ui';
import YearView from '@/features/planner2027/YearView';
import MonthView from '@/features/planner2027/MonthView';
import PanelliniesView from '@/features/planner2027/PanelliniesView';
import HabitsView from '@/features/planner2027/HabitsView';
import RewardsView from '@/features/planner2027/RewardsView';
import ProgrammataDownloads from '@/features/planner2027/ProgrammataDownloads';
import '@/features/planner2027/planner.css';

type Tab = 'year' | 'month' | 'panellinies' | 'habits' | 'rewards';

const TABS: { id: Tab; label: string; icon: React.ElementType }[] = [
  { id: 'month', label: 'Μήνας', icon: CalendarDays },
  { id: 'year', label: 'Έτος', icon: CalendarRange },
  { id: 'panellinies', label: 'Πανελλήνιες 2027', icon: GraduationCap },
  { id: 'habits', label: 'Habits & Tasks', icon: Sprout },
];

function isTab(value: string | null): value is Tab {
  return value === 'rewards' || TABS.some((t) => t.id === value);
}

/** Μετατρέπει έναν setter που δέχεται raw τιμή σε setter με «καθαρή» (normalized) τιμή. */
function useNormalized<T>(
  raw: unknown,
  setRaw: React.Dispatch<React.SetStateAction<unknown>>,
  normalize: (v: unknown) => T
): [T, (updater: (prev: T) => T) => void] {
  const value = useMemo(() => normalize(raw), [raw, normalize]);
  const set = useCallback(
    (updater: (prev: T) => T) => setRaw((prev: unknown) => updater(normalize(prev))),
    [setRaw, normalize]
  );
  return [value, set];
}

const Planner2027Page: React.FC = () => {
  const [params, setParams] = useSearchParams();
  const realToday = todayKey();
  const focusDate = clampToPlannerYear(realToday);
  const focusMonth = parseDateKey(focusDate)?.monthIndex ?? 0;

  const tab: Tab = isTab(params.get('tab')) ? (params.get('tab') as Tab) : 'month';
  const monthParam = Number(params.get('m'));
  const monthIndex =
    Number.isInteger(monthParam) && monthParam >= 1 && monthParam <= 12
      ? monthParam - 1
      : focusMonth;

  const go = useCallback(
    (next: { tab?: Tab; month?: number }) => {
      setParams(
        (prev) => {
          const p = new URLSearchParams(prev);
          if (next.tab) p.set('tab', next.tab);
          if (next.month !== undefined)
            p.set('m', String(Math.min(11, Math.max(0, next.month)) + 1));
          return p;
        },
        { replace: false, state: { keepScroll: true }, preventScrollReset: true }
      );
    },
    [setParams]
  );

  const [rawMonths, setRawMonths, syncedMonths] = useSyncedStorage<unknown>(
    STORAGE_KEYS.months,
    DEFAULT_MONTHS
  );
  const [rawPan, setRawPan, syncedPan] = useSyncedStorage<unknown>(STORAGE_KEYS.panellinies, null);
  const [rawHabits, setRawHabits, syncedHabits] = useSyncedStorage<unknown>(
    STORAGE_KEYS.habits,
    null
  );
  const [syllabus, setSyllabusRaw] = useSyncedStorage<ProgressMap>(SYLLABUS_STORAGE_KEY, {});

  const [months, setMonths] = useNormalized<MonthsState>(rawMonths, setRawMonths, normalizeMonths);
  const [pan, setPan] = useNormalized<PanState>(rawPan, setRawPan, normalizePan);
  const [habits, setHabits] = useNormalized<HabitsState>(rawHabits, setRawHabits, normalizeHabits);

  // Οι προεπιλογές (π.χ. αρχικά habits) αποθηκεύονται μία φορά, ώστε τα ids να μένουν σταθερά.
  useEffect(() => {
    if (syncedPan && rawPan === null) setRawPan(defaultPanState());
  }, [syncedPan, rawPan, setRawPan]);
  useEffect(() => {
    if (syncedHabits && rawHabits === null) setRawHabits(defaultHabitsState());
  }, [syncedHabits, rawHabits, setRawHabits]);

  const setSyllabus = useCallback(
    (updater: (prev: ProgressMap) => ProgressMap) => setSyllabusRaw((prev) => updater(prev)),
    [setSyllabusRaw]
  );

  const stats = useMemo(
    () => computeStats(months, pan, habits, syllabus),
    [months, pan, habits, syllabus]
  );
  const { level } = levelFromXp(stats.xp);

  // --- Ξεκλείδωμα rewards & achievements ---
  const ready = syncedMonths && syncedPan && syncedHabits;
  const unlocked = useMemo(() => {
    const rewards = REWARDS.filter((r) => stats.xp >= r.xp).map((r) => `reward:${r.id}`);
    const achievements = computeAchievements(stats)
      .filter((a) => a.unlocked)
      .map((a) => `ach:${a.id}`);
    return [...rewards, ...achievements];
  }, [stats]);
  const [toast, setToast] = useState<string[] | null>(null);

  useEffect(() => {
    if (!ready || rawHabits === null) return;
    const fresh = unlocked.filter((id) => !habits.cat.seen.includes(id));
    if (!fresh.length) return;
    const newRewards = fresh
      .filter((id) => id.startsWith('reward:'))
      .map((id) => id.slice(7) as RewardId);
    setHabits((prev) => ({
      ...prev,
      cat: {
        ...prev.cat,
        seen: Array.from(new Set([...prev.cat.seen, ...fresh])),
        equipped: Array.from(new Set([...prev.cat.equipped, ...newRewards])),
      },
    }));
    setToast(fresh);
  }, [ready, rawHabits, unlocked, habits.cat.seen, setHabits]);

  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => setToast(null), 6000);
    return () => window.clearTimeout(id);
  }, [toast]);

  const toastText = useMemo(() => {
    if (!toast) return '';
    const achievements = computeAchievements(stats);
    return toast
      .map((id) => {
        if (id.startsWith('reward:'))
          return `🎁 ${REWARDS.find((r) => `reward:${r.id}` === id)?.title ?? ''}`;
        const a = achievements.find((x) => `ach:${x.id}` === id);
        return a ? `${a.emoji} ${a.title}` : '';
      })
      .filter(Boolean)
      .join(' · ');
  }, [toast, stats]);

  const ctx: PlannerContextValue = {
    months,
    setMonths,
    pan,
    setPan,
    habits,
    setHabits,
    syllabus,
    setSyllabus,
    stats,
    focusDate,
    realToday,
  };

  return (
    <PlannerContext.Provider value={ctx}>
      <div className="pp-root min-h-screen px-3 pb-16 pt-4 sm:px-6 sm:pt-6">
        <div className="mx-auto max-w-6xl">
          <ProgrammataDownloads />

          {/* Hero */}
          <header className="pp-card relative mb-6 overflow-hidden p-5 sm:p-8">
            <div className="pointer-events-none absolute inset-0 opacity-70" aria-hidden>
              <PixelSprite
                sprite={STAR}
                size={18}
                className="pp-twinkle absolute left-[6%] top-[14%]"
              />
              <PixelSprite
                sprite={SPARKLE}
                size={16}
                className="pp-twinkle pp-delay-1 absolute left-[42%] top-[8%]"
              />
              <PixelSprite
                sprite={HEART}
                size={18}
                className="pp-twinkle pp-delay-2 absolute bottom-[12%] left-[30%]"
              />
              <PixelSprite
                sprite={STAR}
                size={14}
                className="pp-twinkle pp-delay-1 absolute right-[30%] bottom-[16%]"
              />
            </div>
            <div className="relative flex flex-col items-center gap-5 text-center sm:flex-row sm:text-left">
              <div className="pp-card-soft shrink-0 p-3">
                <PixelCat
                  size={104}
                  equipped={habits.cat.equipped}
                  celebrate={!!toast}
                  title={`Η μαθήτρια ${habits.cat.name}`}
                />
              </div>
              <div className="flex-1">
                <p className="text-xs font-black uppercase tracking-[0.25em] text-[color:var(--pp-pink-3)]">
                  TechNotesGR
                </p>
                <h1 className="mt-1 text-3xl font-black leading-tight sm:text-5xl">
                  Annual Planner{' '}
                  <span className="pp-digits text-[color:var(--pp-pink-3)]">{PLANNER_YEAR}</span>
                </h1>
                <p className="mt-2 max-w-xl text-sm font-semibold text-[color:var(--pp-muted)] sm:text-base">
                  Στόχοι, μελέτη, habits και Πανελλήνιες σε ένα σημείο. Κάθε βήμα σου ταΐζει τη
                  μαθήτρια με XP.
                </p>
              </div>
              <button
                type="button"
                onClick={() => go({ tab: 'rewards' })}
                className="pp-card-soft flex shrink-0 flex-col items-center px-5 py-3 transition-transform hover:-translate-y-0.5"
                aria-label={`Level ${level}, ${stats.xp} XP. Άνοιγμα rewards`}
              >
                <span className="pp-digits text-3xl font-black text-[color:var(--pp-pink-3)]">
                  LV {level}
                </span>
                <span className="pp-digits text-sm font-black">{stats.xp} XP</span>
              </button>
            </div>
          </header>

          {/* Καρτέλες */}
          <nav
            className="pp-no-print sticky top-20 z-20 -mx-3 mb-4 overflow-x-auto rounded-2xl bg-[color:var(--pp-surface)]/90 px-3 py-2 shadow-sm backdrop-blur sm:mx-0 sm:px-2"
            aria-label="Ενότητες planner"
          >
            <div className="flex gap-1.5" role="tablist">
              {TABS.map((t) => {
                const Icon = t.icon;
                return (
                  <button
                    key={t.id}
                    type="button"
                    role="tab"
                    aria-selected={tab === t.id}
                    className="pp-chip"
                    onClick={() => go({ tab: t.id })}
                  >
                    <Icon className="h-4 w-4" aria-hidden />
                    {t.label}
                  </button>
                );
              })}
            </div>
          </nav>

          {(tab === 'month' || tab === 'habits') && (
            <div className="pp-no-print -mx-3 mb-5 overflow-x-auto px-3 sm:mx-0 sm:px-0">
              <div className="flex gap-1" role="group" aria-label="Επιλογή μήνα">
                {MONTH_NAMES_SHORT.map((name, m) => (
                  <button
                    key={name}
                    type="button"
                    className="pp-chip !px-2.5 !py-1 !text-xs"
                    aria-pressed={m === monthIndex}
                    onClick={() => go({ month: m })}
                  >
                    {name}
                    {m === focusMonth && realToday.startsWith(String(PLANNER_YEAR)) && (
                      <span
                        className="block h-1.5 w-1.5 rounded-full bg-current"
                        aria-label="τρέχων μήνας"
                      />
                    )}
                  </button>
                ))}
              </div>
            </div>
          )}

          <AnimatePresence mode="wait">
            <motion.div
              key={tab}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.18 }}
            >
              {tab === 'year' && <YearView onOpenMonth={(m) => go({ tab: 'month', month: m })} />}
              {tab === 'month' && (
                <MonthView monthIndex={monthIndex} onChangeMonth={(m) => go({ month: m })} />
              )}
              {tab === 'panellinies' && <PanelliniesView />}
              {tab === 'habits' && (
                <HabitsView monthIndex={monthIndex} onChangeMonth={(m) => go({ month: m })} />
              )}
              {tab === 'rewards' && <RewardsView />}
            </motion.div>
          </AnimatePresence>

          <p className="mt-10 text-center text-xs font-semibold text-[color:var(--pp-muted)]">
            Η πρόοδός σου αποθηκεύεται στον λογαριασμό σου και σε αυτή τη συσκευή.
          </p>
        </div>

        <AnimatePresence>
          {toast && toastText && (
            <motion.div
              role="status"
              initial={{ opacity: 0, y: 40 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 40 }}
              className="pp-card fixed inset-x-0 bottom-4 z-50 mx-auto flex w-[min(92vw,30rem)] items-center gap-3 p-3"
            >
              <PixelCat size={56} equipped={habits.cat.equipped} celebrate />
              <div className="flex-1">
                <p className="text-xs font-black uppercase tracking-wide text-[color:var(--pp-pink-3)]">
                  Ξεκλείδωσες!
                </p>
                <p className="text-sm font-bold">{toastText}</p>
              </div>
              <button
                type="button"
                className="p-1"
                onClick={() => setToast(null)}
                aria-label="Κλείσιμο"
              >
                <X className="h-4 w-4" aria-hidden />
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </PlannerContext.Provider>
  );
};

export default Planner2027Page;
