import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { CheckCircle2, Circle, Search, RotateCcw, BookOpen } from 'lucide-react';
import { PageMenuIcon } from '@/data/menuIcons';
import { useSyncedStorage } from '@/utils/useSyncedStorage';

type Lesson = {
  id: number;
  title: string;
};

type ProgressMap = Record<number, boolean> & { v?: 2 | 3 };

const STORAGE_KEY = 'syllabusProgress:v1';

const LESSONS: Lesson[] = [
  { id: 1, title: 'Ανάλυση προβλήματος' },
  { id: 2, title: 'Σταθερές, μεταβλητές, εκφράσεις' },
  { id: 3, title: 'Ο αλγόριθμος' },
  { id: 4, title: 'Η δομή ακολουθίας' },
  { id: 5, title: 'Προγράμματα σε ΓΛΩΣΣΑ' },
  { id: 6, title: 'Απλή και σύνθετη επιλογή' },
  { id: 7, title: 'Πολλαπλή επιλογή' },
  { id: 8, title: 'Η εντολή ΕΠΙΛΕΞΕ' },
  { id: 9, title: 'Εμφωλευμένες δομές επιλογής' },
  { id: 10, title: 'Η εντολή ΟΣΟ ... ΕΠΑΝΑΛΑΒΕ' },
  { id: 11, title: 'Η εντολή ΜΕΧΡΙΣ_ΟΤΟΥ' },
  { id: 12, title: 'Η εντολή ΓΙΑ ... ΑΠΟ ... ΜΕΧΡΙ' },
  { id: 13, title: 'Εμφωλευμένοι βρόχοι' },
  { id: 14, title: 'Μετατροπές δομών επανάληψης' },
  { id: 15, title: 'Διαγράμματα ροής και δομές επανάληψης' },
  { id: 16, title: 'Αριθμητικά προβλήματα' },
  { id: 17, title: 'Μονοδιάστατοι πίνακες' },
  { id: 18, title: 'Ταξινόμηση' },
  { id: 19, title: 'Συγχώνευση και συνένωση πινάκων' },
  { id: 20, title: 'Προβλήματα συχνοτήτων' },
  { id: 21, title: 'Αναζήτηση' },
  { id: 22, title: 'Φυσική γλώσσα κατά βήματα' },
  { id: 23, title: 'Ολίσθηση και πολλαπλασιασμός αλά ρωσικά' },
  { id: 24, title: 'Ανάλυση προβλημάτων και «διαίρει και βασίλευε»' },
  { id: 25, title: 'Δισδιάστατοι πίνακες' },
  { id: 26, title: 'Αναζήτηση και ταξινόμηση σε δισδιάστατους πίνακες' },
  { id: 27, title: 'Υποπρογράμματα' },
  { id: 28, title: 'Προγραμματισμός και προγραμματιστικά περιβάλλοντα' },
  { id: 29, title: 'Η δομή δεδομένων «Στοίβα»' },
  { id: 30, title: 'Η δομή δεδομένων «Ουρά»' },
  { id: 31, title: 'Στοίβα χρόνου εκτέλεσης' },
  { id: 32, title: 'Λίστες' },
  { id: 33, title: 'Δένδρα' },
  { id: 34, title: 'Γράφοι' },
  { id: 35, title: 'Αντικειμενοστραφής προγραμματισμός' },
  { id: 36, title: 'Εκσφαλμάτωση' },
];

/** Πρώτη λίστα (34 μαθήματα) → τρέχουσα αρίθμηση. */
const LEGACY_TO_CURRENT: Record<number, number[]> = {
  1: [1],
  2: [2],
  3: [3],
  4: [4],
  5: [5],
  6: [6],
  7: [7],
  8: [8],
  9: [9],
  10: [10],
  11: [11],
  12: [12],
  13: [13, 14],
  14: [16],
  15: [17],
  16: [18],
  17: [21],
  18: [23],
  19: [24],
  20: [22],
  21: [25],
  22: [26],
  23: [27],
  24: [27],
  25: [27],
  26: [28],
  27: [29],
  28: [30],
  29: [31],
  30: [32],
  31: [33],
  32: [34],
  33: [35],
  34: [36],
};

/** Η λίστα των 38, πριν αφαιρεθούν τα μαθήματα 10 και 18. */
function fromThirtyEight(id: number): number | null {
  if (id === 10 || id === 18) return null;
  if (id < 10) return id;
  if (id < 18) return id - 1;
  return id - 2;
}

function withCurrentLessons(saved: ProgressMap): ProgressMap {
  if (saved.v === 3) return saved;
  const next: ProgressMap = { v: 3 };
  if (saved.v === 2) {
    for (const [key, checked] of Object.entries(saved)) {
      if (key === 'v' || !checked) continue;
      const id = fromThirtyEight(Number(key));
      if (id) next[id] = true;
    }
    return next;
  }
  for (const [oldId, newIds] of Object.entries(LEGACY_TO_CURRENT)) {
    if (!saved[Number(oldId)]) continue;
    for (const id of newIds) next[id] = true;
  }
  return next;
}

const ProgressTrackerPage: React.FC = () => {
  const [search, setSearch] = useState('');
  const [completed, setCompleted, synced] = useSyncedStorage<ProgressMap>(STORAGE_KEY, {});
  const progress = useMemo(() => withCurrentLessons(completed), [completed]);

  useEffect(() => {
    if (!synced || completed.v === 3) return;
    setCompleted(withCurrentLessons(completed));
  }, [synced, completed, setCompleted]);

  const toggleLesson = (id: number) => {
    setCompleted((prev) => {
      const base = withCurrentLessons(prev);
      return { ...base, [id]: !base[id] };
    });
  };

  const resetAll = () => {
    if (!window.confirm('Θέλεις να μηδενίσεις όλη την πρόοδο;')) return;
    setCompleted({ v: 3 });
  };

  const filteredLessons = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return LESSONS;
    return LESSONS.filter((l) => l.title.toLowerCase().includes(q) || String(l.id).includes(q));
  }, [search]);

  const doneCount = useMemo(() => LESSONS.filter((l) => progress[l.id]).length, [progress]);
  const progressPercent = Math.round((doneCount / LESSONS.length) * 100);

  const isAllComplete = LESSONS.length > 0 && doneCount === LESSONS.length;
  const [showConfetti, setShowConfetti] = useState(false);
  const wasAllCompleteRef = useRef(isAllComplete);

  useEffect(() => {
    const wasComplete = wasAllCompleteRef.current;
    wasAllCompleteRef.current = isAllComplete;
    if (isAllComplete && !wasComplete) {
      setShowConfetti(true);
      const timer = setTimeout(() => setShowConfetti(false), 3000);
      return () => clearTimeout(timer);
    }
  }, [isAllComplete]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-coral-wash via-white to-coral-wash dark:from-[#2d1c48] dark:via-[#2d1c48] dark:to-[#1a1028] p-4 sm:p-6">
      {showConfetti && (
        <div className="fixed inset-0 pointer-events-none z-50 overflow-hidden">
          {Array.from({ length: 80 }).map((_, i) => (
            <motion.div
              key={i}
              className="absolute w-3 h-3 rounded-full"
              style={{
                left: `${Math.random() * 100}%`,
                top: '-10%',
                backgroundColor: ['#fda8a9', '#10b981', '#3b82f6', '#f59e0b', '#ef4444'][
                  Math.floor(Math.random() * 5)
                ],
              }}
              initial={{ y: 0, opacity: 1, rotate: 0 }}
              animate={{
                y: window.innerHeight + 100,
                opacity: 0,
                rotate: 360 * (Math.random() > 0.5 ? 1 : -1),
                x: (Math.random() - 0.5) * 200,
              }}
              transition={{
                duration: 2 + Math.random() * 2,
                delay: Math.random() * 0.5,
                ease: 'easeOut',
              }}
            />
          ))}
        </div>
      )}
      <div className="max-w-5xl mx-auto">
        <div className="bg-white/90 dark:bg-[#3a2658]/90 rounded-3xl border-2 border-coral-accent/25 dark:border-white/15 shadow-xl p-5 sm:p-7 mb-5">
          <div className="flex flex-col items-center text-center">
            <PageMenuIcon
              icon="progressTracker"
              wrapperClassName="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-[#ff97b2]/15 dark:bg-white/10 mb-3"
              className="w-9 h-9"
            />
            <h1 className="text-3xl sm:text-4xl font-black text-gray-900 dark:text-[#faf5ef] tracking-tight">
              Διαδραστικός Χάρτης Ύλης
            </h1>
            <p className="mt-2 text-gray-600 dark:text-gray-300">
              Παρακολούθησε την πρόοδό σου σε όλη την ύλη, από το μάθημα 1 έως το 36.
            </p>
          </div>

          <div className="flex justify-end mt-4">
            <button
              onClick={resetAll}
              className="px-4 py-2 rounded-xl bg-white dark:bg-[#2d1c48] border border-coral-accent/30 dark:border-white/15 text-coral-strong dark:text-coral-light font-semibold inline-flex items-center gap-2 hover:border-coral-accent transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
              Reset
            </button>
          </div>

          <div className="mt-5">
            <div className="flex items-center justify-between text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
              <span>Πρόοδος</span>
              <span>
                {doneCount}/{LESSONS.length} ({progressPercent}%)
              </span>
            </div>
            <div className="h-3 w-full rounded-full bg-coral-accent/15 dark:bg-[#2d1c48] overflow-hidden">
              <motion.div
                className="h-full bg-gradient-to-r from-coral-accent to-coral-strong"
                initial={{ width: 0 }}
                animate={{ width: `${progressPercent}%` }}
                transition={{ duration: 0.5 }}
              />
            </div>
          </div>

          <div className="mt-5 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Αναζήτηση μαθήματος..."
              aria-label="Αναζήτηση μαθήματος"
              className="w-full pl-10 pr-3 py-2.5 rounded-xl border-2 border-coral-accent/25 dark:border-white/15 bg-white dark:bg-[#2d1c48] dark:text-white focus:outline-none focus:border-coral-accent"
            />
          </div>
        </div>

        <div className="space-y-2">
          {filteredLessons.map((lesson) => {
            const isDone = Boolean(progress[lesson.id]);
            return (
              <button
                key={lesson.id}
                type="button"
                onClick={() => toggleLesson(lesson.id)}
                className={`w-full text-left rounded-2xl border p-4 transition ${
                  isDone
                    ? 'bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-700'
                    : 'bg-white dark:bg-[#2d1c48] border-coral-accent/25 dark:border-white/15'
                }`}
              >
                <div className="flex items-center gap-3">
                  {isDone ? (
                    <CheckCircle2 className="w-5 h-5 text-green-600" />
                  ) : (
                    <Circle className="w-5 h-5 text-coral-accent" />
                  )}
                  <span className="font-bold text-gray-900 dark:text-white shrink-0">
                    Μάθημα {lesson.id}
                  </span>
                  <BookOpen className="w-4 h-4 text-coral-accent/80 hidden sm:block" />
                  <span className="text-gray-700 dark:text-gray-300">{lesson.title}</span>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default ProgressTrackerPage;
