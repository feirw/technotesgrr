import React from 'react';
import { motion } from 'framer-motion';
import { Play, Pause, RotateCcw, Target, Clock3, Trophy } from 'lucide-react';
import { PageMenuIcon } from '@/data/menuIcons';
import ShareResultButton from '@/components/shared/ShareResultButton';
import { useStudyTimer } from '@/hooks/useStudyTimer';

const RING_R = 108;
const RING_C = 2 * Math.PI * RING_R;

const StudyTimerPage: React.FC = () => {
  const timer = useStudyTimer();
  const { state } = timer;

  return (
    <div className="min-h-screen bg-gradient-to-br from-coral-wash via-white to-coral-wash p-4 transition-colors duration-500 dark:from-[#2d1c48] dark:via-[#2d1c48] dark:to-[#1a1028] sm:p-8">
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {timer.liveMessage}
      </div>

      <div className="mx-auto max-w-4xl">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-3xl border-2 border-coral-accent/25 bg-white/90 p-6 shadow-xl backdrop-blur-sm dark:border-white/15 dark:bg-[#3a2658]/90 sm:p-8"
        >
          <div className="mb-2 flex flex-col items-center">
            <PageMenuIcon
              icon="studyTimer"
              wrapperClassName="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-[#ff97b2]/15 dark:bg-white/10 mb-3"
              className="w-9 h-9"
            />
            <h1 className="text-center text-3xl font-black tracking-tight text-gray-900 dark:text-[#faf5ef] sm:text-4xl">
              Χρονόμετρο μελέτης
            </h1>
          </div>
          <p className="mb-8 text-center text-gray-600 dark:text-gray-300">
            Ξεκινάει από το 0. Space έναρξη/παύση, R μηδενισμός.
          </p>

          <div className="mb-8 flex flex-col items-center">
            <div className="relative h-64 w-64 sm:h-72 sm:w-72">
              <svg viewBox="0 0 240 240" className="h-full w-full -rotate-90" aria-hidden>
                <circle
                  cx="120"
                  cy="120"
                  r={RING_R}
                  fill="none"
                  className="stroke-coral-accent/15 dark:stroke-white/10"
                  strokeWidth="14"
                />
                <circle
                  cx="120"
                  cy="120"
                  r={RING_R}
                  fill="none"
                  className="stroke-coral-accent"
                  strokeWidth="14"
                  strokeLinecap="round"
                  strokeDasharray={RING_C}
                  strokeDashoffset={RING_C * (1 - timer.goalProgress / 100)}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <p
                  className="text-5xl font-black tabular-nums leading-none text-coral-accent dark:text-coral-light sm:text-6xl"
                  aria-label={`Χρόνος ${timer.countdown}`}
                >
                  {timer.countdown}
                </p>
                <p className="mt-2 text-sm font-semibold text-gray-500 dark:text-gray-300">
                  {state.isRunning ? 'σε εξέλιξη' : 'σε παύση'}
                </p>
              </div>
            </div>
          </div>

          <div className="mb-8 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={timer.onStartPause}
              aria-label={state.isRunning ? 'Παύση' : 'Έναρξη'}
              className="flex min-h-11 items-center gap-2 rounded-xl bg-coral-accent px-5 py-3 font-bold text-white shadow transition-colors hover:bg-coral-strong"
            >
              {state.isRunning ? <Pause className="h-5 w-5" aria-hidden /> : <Play className="h-5 w-5" aria-hidden />}
              {state.isRunning ? 'Παύση' : 'Έναρξη'}
            </button>
            <button
              type="button"
              onClick={timer.onReset}
              aria-label="Μηδενισμός χρονόμετρου"
              className="flex min-h-11 items-center gap-2 rounded-xl border-2 border-coral-accent/35 bg-white px-5 py-3 font-bold text-coral-strong transition-colors hover:border-coral-accent dark:border-white/15 dark:bg-[#2d1c48] dark:text-coral-light"
            >
              <RotateCcw className="h-5 w-5" aria-hidden />
              Μηδενισμός
            </button>
          </div>

          <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-coral-accent/25 bg-coral-wash p-4 dark:border-white/15 dark:bg-[#2d1c48]">
              <div className="mb-1 flex items-center gap-1 text-sm text-gray-600 dark:text-gray-300">
                <Clock3 className="h-4 w-4" aria-hidden />
                Σημερινός χρόνος
              </div>
              <div className="text-2xl font-black tabular-nums text-coral-accent dark:text-coral-light">
                {timer.todayElapsed}
              </div>
              <div className="mt-1 text-xs text-gray-500 dark:text-gray-400">{timer.studiedMin} λεπτά</div>
              <button
                type="button"
                onClick={timer.onResetDay}
                className="mt-3 text-sm font-bold text-coral-strong underline-offset-2 hover:underline dark:text-coral-light"
              >
                Μηδενισμός ημέρας
              </button>
            </div>
            <div className="rounded-xl border border-coral-accent/25 bg-coral-wash p-4 dark:border-white/15 dark:bg-[#2d1c48]">
              <div className="mb-1 text-sm text-gray-600 dark:text-gray-300">Ημερήσιος στόχος</div>
              <div className="flex items-center gap-2">
                <Target className="h-4 w-4 text-coral-accent" aria-hidden />
                <input
                  type="number"
                  min={10}
                  max={720}
                  step={5}
                  value={state.dailyGoalMin}
                  onChange={(e) => timer.onGoal(Number(e.target.value))}
                  aria-label="Ημερήσιος στόχος σε λεπτά"
                  className="w-24 rounded border border-coral-accent/40 bg-white px-2 py-1 font-bold text-coral-strong dark:border-white/15 dark:bg-[#3a2658] dark:text-coral-light"
                />
                <span className="text-sm text-gray-600 dark:text-gray-300">λεπτά</span>
              </div>
            </div>
          </div>

          <div className="mb-3 flex justify-between text-sm font-semibold text-gray-700 dark:text-gray-200">
            <span>Πρόοδος στόχου</span>
            <span>{timer.goalProgress}%</span>
          </div>
          <div
            className="mb-2 h-3 overflow-hidden rounded-full bg-coral-accent/15"
            role="progressbar"
            aria-valuenow={timer.goalProgress}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Πρόοδος ημερήσιου στόχου"
          >
            <motion.div
              className="h-full bg-gradient-to-r from-coral-accent to-coral-strong"
              initial={{ width: 0 }}
              animate={{ width: `${timer.goalProgress}%` }}
              transition={{ duration: 0.4 }}
            />
          </div>

          {timer.goalReached && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className="mt-5 rounded-xl border border-green-200 bg-green-50 p-4 text-center dark:border-green-800 dark:bg-green-950/30"
            >
              <p className="mb-4 flex items-center justify-center gap-2 font-semibold text-green-700 dark:text-green-400">
                <Trophy className="h-5 w-5" aria-hidden />
                Μπράβο! Ο σημερινός στόχος μελέτης ολοκληρώθηκε.
                {state.streakDays > 0 ? ` Σερί ${state.streakDays} ημερών.` : ''}
              </p>
              <ShareResultButton
                data={{
                  kind: 'streak',
                  days: Math.max(state.streakDays, 1),
                  minutesToday: timer.studiedMin,
                }}
              />
            </motion.div>
          )}
        </motion.div>
      </div>
    </div>
  );
};

export default StudyTimerPage;
