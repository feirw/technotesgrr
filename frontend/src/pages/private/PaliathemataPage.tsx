import React, { useState, useMemo, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, Calendar, X, FileText, Download } from 'lucide-react';
import Palia from '@/components/private/Palia';
import { MENU_ICONS, MenuIconImg } from '@/data/menuIcons';
import { downloadPdfsAsZip, type ZipProgressPhase } from '@/utils/downloadPdfsZip';

/**
 * ═══════════════════════════════════════════════════════════════
 * 📝 PALIATHEMATA PAGE - technotesgr
 * ═══════════════════════════════════════════════════════════════
 */

// ═══════════════════════════════════════════════════════════════
// 🦕 TYPES & INTERFACES
// ═══════════════════════════════════════════════════════════════

type ExamMode =
  | 'kanonikes'
  | 'epanaliptikes'
  | 'oefe-a'
  | 'oefe-b'
  | 'eimaste-mesa-a'
  | 'eimaste-mesa-b'
  | 'eimaste-mesa-c'
  | 'trapeza-thema-b'
  | 'trapeza-thema-d'
  | 'askiseis-panellinies';

interface ExamItem {
  id: string;
  label: string;
  /** Πλήρες μονοπάτι PDF όταν δεν ακολουθεί το πρότυπο `/pdfs/{mode}/{id}.pdf`. */
  path?: string;
}

interface TopicCardProps {
  item: ExamItem;
  mode: ExamMode;
  isSelected: boolean;
  onClick: () => void;
  index: number;
}

interface ModeTabConfig {
  mode: ExamMode;
  label: string;
  mobileLabel: string;
  count: number;
}

// ═══════════════════════════════════════════════════════════════
// 📊 ΔΕΔΟΜΕΝΑ
// ═══════════════════════════════════════════════════════════════

const KANONIKES_YEARS: number[] = [
  2000, 2001, 2002, 2003, 2004, 2005, 2006, 2007, 2008, 2009, 2010, 2011, 2012, 2013, 2014, 2015,
  2016, 2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025, 2026,
];

const EPANALIPTIKES_YEARS: number[] = [
  2000, 2001, 2002, 2003, 2004, 2005, 2006, 2007, 2008, 2009, 2010, 2011, 2012, 2013, 2014, 2015,
  2016, 2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025, 2026,
];

const OEFE_YEARS2: number[] = [
  2006, 2007, 2008, 2009, 2010, 2011, 2012, 2013, 2014, 2015, 2016, 2017, 2018, 2019, 2020, 2021,
  2022, 2023, 2024, 2025,2026
];

const OEFE_YEARS1: number[] = [2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025,2026];

const EIMASTE_MESA_MONTHS: Record<string, string> = {
  oct: 'Οκτώβριος',
  jan: 'Ιανουάριος',
  april: 'Απρίλιος',
};

const EIMASTE_MESA_A_IDS = ['oct25', 'oct24', 'oct23', 'oct22', 'oct21'];
const EIMASTE_MESA_B_IDS = ['jan26', 'jan25', 'jan24', 'jan23', 'jan22', 'jan21', 'jan20'];
const EIMASTE_MESA_C_IDS = ['april25', 'april24', 'april23', 'april22', 'april21', 'april20'];

const yearsToItems = (years: number[]): ExamItem[] =>
  years.map((year) => ({ id: year.toString(), label: year.toString() }));

const KANONIKES_EXTRA_BY_YEAR: Record<string, ExamItem[]> = {
  '2016': [
    {
      id: '2016_old',
      label: '2016 old',
      path: '/pdfs/kanonikes/palio_aepp_2016_panellinies_net.pdf',
    },
  ],
  '2020': [
    {
      id: '2020_old',
      label: '2020 old',
      path: '/pdfs/kanonikes/old_aepp_2020_panellinies_net.pdf',
    },
  ],
};

const KANONIKES_ITEMS: ExamItem[] = yearsToItems(KANONIKES_YEARS).flatMap((item) =>
  KANONIKES_EXTRA_BY_YEAR[item.id] ? [item, ...KANONIKES_EXTRA_BY_YEAR[item.id]] : [item],
);

const EPANALIPTIKES_EXTRA_BY_YEAR: Record<string, ExamItem[]> = {
  '2016': [
    {
      id: '2016_palaio',
      label: '2016 παλαιό',
      path: '/pdfs/epanaliptikes/epanal_palio_aepp_2016_panellinies_net.pdf',
    },
  ],
  '2020': [
    {
      id: '2020_palaio',
      label: '2020 παλαιό',
      path: '/pdfs/epanaliptikes/2020_old.pdf',
    },
  ],
};

const EPANALIPTIKES_ITEMS: ExamItem[] = yearsToItems(EPANALIPTIKES_YEARS).flatMap((item) =>
  EPANALIPTIKES_EXTRA_BY_YEAR[item.id] ? [item, ...EPANALIPTIKES_EXTRA_BY_YEAR[item.id]] : [item],
);

const parseEimasteMesaId = (id: string): ExamItem => {
  const match = id.match(/^([a-z]+)(\d{2})$/);
  if (!match) return { id, label: id };
  const [, month, yy] = match;
  const monthLabel = EIMASTE_MESA_MONTHS[month] ?? month;
  return { id, label: `${monthLabel} 20${yy}` };
};

const EIMASTE_MESA_A = EIMASTE_MESA_A_IDS.map(parseEimasteMesaId);
const EIMASTE_MESA_B = EIMASTE_MESA_B_IDS.map(parseEimasteMesaId);
const EIMASTE_MESA_C = EIMASTE_MESA_C_IDS.map(parseEimasteMesaId);

const numberedTrapezaItems = (count: number): ExamItem[] =>
  Array.from({ length: count }, (_, i) => {
    const n = i + 1;
    return { id: n.toString(), label: `Θέμα ${n}` };
  });

const TRAPEZA_THEMA_B = numberedTrapezaItems(75);
const TRAPEZA_THEMA_D = numberedTrapezaItems(80);

const ASKISEIS_PANELLINIES: ExamItem[] = [
  {
    id: 'thema-a',
    label: 'Θέμα Α',
    path: '/pdfs/askiseis-panellinies/thema-a.pdf',
  },
  {
    id: 'thema-g',
    label: 'Θέμα Γ',
    path: '/pdfs/askiseis-panellinies/thema-g.pdf',
  },
  {
    id: 'thema-d',
    label: 'Θέμα Δ',
    path: '/pdfs/askiseis-panellinies/thema-d.pdf',
  },
];

const MODE_ITEMS: Record<ExamMode, ExamItem[]> = {
  kanonikes: KANONIKES_ITEMS,
  epanaliptikes: EPANALIPTIKES_ITEMS,
  'oefe-a': yearsToItems(OEFE_YEARS1),
  'oefe-b': yearsToItems(OEFE_YEARS2),
  'eimaste-mesa-a': EIMASTE_MESA_A,
  'eimaste-mesa-b': EIMASTE_MESA_B,
  'eimaste-mesa-c': EIMASTE_MESA_C,
  'trapeza-thema-b': TRAPEZA_THEMA_B,
  'trapeza-thema-d': TRAPEZA_THEMA_D,
  'askiseis-panellinies': ASKISEIS_PANELLINIES,
};

const MODE_TABS: ModeTabConfig[] = [
  { mode: 'kanonikes', label: 'Κανονικές', mobileLabel: 'Κανονικές', count: KANONIKES_ITEMS.length },
  {
    mode: 'epanaliptikes',
    label: 'Επαναληπτικές',
    mobileLabel: 'Επαναληπτικές',
    count: EPANALIPTIKES_ITEMS.length,
  },
  { mode: 'oefe-a', label: 'ΟΕΦΕ Α Φάση', mobileLabel: 'ΟΕΦΕ Α', count: OEFE_YEARS1.length },
  { mode: 'oefe-b', label: 'ΟΕΦΕ Β Φάση', mobileLabel: 'ΟΕΦΕ Β', count: OEFE_YEARS2.length },
  {
    mode: 'eimaste-mesa-a',
    label: 'Είμαστε Μέσα · Α',
    mobileLabel: 'Είμαστε Μέσα · Α',
    count: EIMASTE_MESA_A.length,
  },
  {
    mode: 'eimaste-mesa-b',
    label: 'Είμαστε Μέσα · Β',
    mobileLabel: 'Είμαστε Μέσα · Β',
    count: EIMASTE_MESA_B.length,
  },
  {
    mode: 'eimaste-mesa-c',
    label: 'Είμαστε Μέσα · Γ',
    mobileLabel: 'Είμαστε Μέσα · Γ',
    count: EIMASTE_MESA_C.length,
  },
  {
    mode: 'trapeza-thema-b',
    label: 'Τράπεζα Θεμάτων · Β',
    mobileLabel: 'Τράπεζα · Β',
    count: TRAPEZA_THEMA_B.length,
  },
  {
    mode: 'trapeza-thema-d',
    label: 'Τράπεζα Θεμάτων · Δ',
    mobileLabel: 'Τράπεζα · Δ',
    count: TRAPEZA_THEMA_D.length,
  },
  {
    mode: 'askiseis-panellinies',
    label: 'Ασκήσεις από Πανελλήνιες',
    mobileLabel: 'Ασκήσεις',
    count: ASKISEIS_PANELLINIES.length,
  },
];

const YEAR_MODES: ExamMode[] = ['kanonikes', 'epanaliptikes', 'oefe-a', 'oefe-b'];

const getModeLabel = (currentMode: ExamMode): string => {
  const tab = MODE_TABS.find((t) => t.mode === currentMode);
  return tab?.label ?? '';
};

// ═══════════════════════════════════════════════════════════════
// 🎴 TOPIC CARD COMPONENT
// ═══════════════════════════════════════════════════════════════

const TopicCard: React.FC<TopicCardProps> = ({ item, mode, isSelected, onClick, index }) => {
  const staggerDelay = Math.min(index * 0.015, 0.2);
  const isYearMode = YEAR_MODES.includes(mode);

  return (
    <motion.button
      className={`
        relative group p-3 sm:p-5 md:p-6 rounded-xl sm:rounded-2xl font-bold text-base sm:text-lg
        transition-all duration-300 shadow-lg touch-manipulation min-h-[4.5rem] sm:min-h-0
        focus:outline-none focus:ring-2 focus:ring-coral-accent focus:ring-offset-2
        ${
          isSelected
            ? 'bg-coral-accent text-white sm:scale-105 shadow-2xl ring-2 ring-coral-light/60'
            : 'bg-white dark:bg-[#2d1c48] text-gray-800 dark:text-white hover:shadow-xl active:scale-[0.98]'
        }
      `}
      onClick={onClick}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: staggerDelay, duration: 0.2 }}
      whileHover={{ y: -2, scale: 1.02 }}
      whileTap={{ scale: 0.97 }}
      aria-label={`${getModeLabel(mode)} ${item.label}`}
    >
      <div
        className={`font-black mb-1 sm:mb-2 leading-tight ${
          isYearMode ? 'text-lg sm:text-2xl' : 'text-xs sm:text-base'
        }`}
      >
        {item.label}
      </div>

      <div className="flex justify-center">
        <FileText
          className={`w-5 h-5 ${
            isSelected ? 'text-white' : 'text-coral-accent group-hover:text-coral-strong'
          }`}
        />
      </div>

      {!isSelected && (
        <motion.div
          className="absolute inset-0 rounded-xl sm:rounded-2xl bg-coral-accent/10 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none"
          initial={{ opacity: 0 }}
          whileHover={{ opacity: 1 }}
        />
      )}

      {isSelected && (
        <motion.div
          className="absolute -top-2 -right-2 bg-white text-coral-accent rounded-full w-8 h-8 flex items-center justify-center font-bold shadow-lg"
          initial={{ scale: 0, rotate: -180 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ type: 'spring', stiffness: 500 }}
        >
          ✓
        </motion.div>
      )}
    </motion.button>
  );
};

// ═══════════════════════════════════════════════════════════════
// 🏠 MAIN COMPONENT
// ═══════════════════════════════════════════════════════════════

type DownloadProgress = {
  mode: ExamMode;
  done: number;
  total: number;
  phase: ZipProgressPhase;
};

const PaliathemataPage: React.FC = () => {
  const [mode, setMode] = useState<ExamMode>('kanonikes');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [downloadProgress, setDownloadProgress] = useState<DownloadProgress | null>(null);
  const [downloadError, setDownloadError] = useState<string | null>(null);
  const downloadAbortRef = useRef<AbortController | null>(null);
  const downloadingRef = useRef(false);

  const allItems = MODE_ITEMS[mode];

  const filteredItems = useMemo(() => {
    if (!searchQuery.trim()) return allItems;
    const query = searchQuery.trim().toLowerCase();
    return allItems.filter(
      (item) => item.label.toLowerCase().includes(query) || item.id.toLowerCase().includes(query),
    );
  }, [allItems, searchQuery]);

  const selectedItem = allItems.find((item) => item.id === selectedId) ?? null;

  const handleItemClick = (id: string) => {
    setSelectedId(selectedId === id ? null : id);
  };

  const handleModeChange = (newMode: ExamMode) => {
    setMode(newMode);
    setSelectedId(null);
    setSearchQuery('');
  };

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchQuery(e.target.value);
  };

  useEffect(() => {
    if (selectedId == null) return;
    let cancelled = false;
    const raf1 = requestAnimationFrame(() => {
      if (cancelled) return;
      requestAnimationFrame(() => {
        if (cancelled) return;
        document.getElementById('pdf-viewer')?.scrollIntoView({
          behavior: 'smooth',
          block: 'nearest',
        });
      });
    });
    return () => {
      cancelled = true;
      cancelAnimationFrame(raf1);
    };
  }, [selectedId]);

  useEffect(() => {
    return () => {
      downloadAbortRef.current?.abort();
    };
  }, []);

  const handleDownloadAll = async (targetMode: ExamMode) => {
    if (downloadingRef.current) return;
    const items = MODE_ITEMS[targetMode];
    if (items.length === 0) return;
    const tab = MODE_TABS.find((t) => t.mode === targetMode);
    const controller = new AbortController();
    downloadingRef.current = true;
    downloadAbortRef.current = controller;
    setDownloadError(null);
    setDownloadProgress({ mode: targetMode, done: 0, total: items.length, phase: 'fetch' });
    try {
      const { failed } = await downloadPdfsAsZip({
        items: items.map((item) => ({
          path: item.path ?? `/pdfs/${targetMode}/${item.id}.pdf`,
          name: `${item.label}.pdf`,
        })),
        zipName: `Παλιά Θέματα - ${tab?.label ?? targetMode}.zip`,
        signal: controller.signal,
        onProgress: (done, total, phase) => {
          setDownloadProgress({ mode: targetMode, done, total, phase });
        },
      });
      if (failed.length > 0) {
        setDownloadError(`Κατέβηκαν ${items.length - failed.length} από ${items.length} αρχεία.`);
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return;
      setDownloadError('Η λήψη απέτυχε. Δοκίμασε ξανά.');
    } finally {
      downloadingRef.current = false;
      setDownloadProgress(null);
      if (downloadAbortRef.current === controller) downloadAbortRef.current = null;
    }
  };

  const isTopicMode = mode.startsWith('trapeza') || mode === 'askiseis-panellinies';
  const searchPlaceholder = mode.startsWith('eimaste-mesa')
    ? 'Αναζήτηση περιόδου...'
    : isTopicMode
      ? 'Αναζήτηση θέματος...'
      : 'Αναζήτηση έτους...';

  const resultsLabel = mode.startsWith('eimaste-mesa')
    ? filteredItems.length === 1
      ? 'περίοδος'
      : 'περίοδοι'
    : isTopicMode
      ? filteredItems.length === 1
        ? 'θέμα'
        : 'θέματα'
      : filteredItems.length === 1
        ? 'χρονιά'
        : 'χρονιές';

  return (
    <div className="min-h-screen bg-gradient-to-br from-coral-wash via-white to-coral-wash dark:from-[#2d1c48] dark:via-[#2d1c48] dark:to-[#1a1028]">
      {/* Header Section */}
      <header className="border-b border-[#f07f97]/35 dark:border-white/10 bg-white/90 dark:bg-[#3a2658]/90 backdrop-blur-md py-10 sm:py-12 px-4 sm:px-6">
        <div className="relative max-w-4xl mx-auto text-center">
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
          >
            <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-[#ff97b2]/15 dark:bg-white/10 mb-3">
              <MenuIconImg src={MENU_ICONS.paliathemata} className="w-9 h-9" />
            </div>
            <h1 className="text-3xl sm:text-4xl font-black text-gray-900 dark:text-[#faf5ef] tracking-tight">
              Παλαιά Θέματα
            </h1>
          </motion.div>
        </div>
      </header>

      {/* Tabs & Search Section */}
      <div className="sticky top-0 z-40 bg-white/95 dark:bg-[#3a2658]/95 backdrop-blur-lg shadow-lg border-b border-coral-accent/20 dark:border-white/15 [overflow-anchor:none]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 sm:py-6">
          <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4 mb-5 sm:mb-6">
            <div
              className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-3 xl:grid-cols-5 gap-2 w-full"
              role="tablist"
              aria-label="Επιλογή κατηγορίας"
            >
              {MODE_TABS.map((tab) => {
                const selected = mode === tab.mode;
                const isDownloading = downloadProgress?.mode === tab.mode;
                return (
                  <div
                    key={tab.mode}
                    className={`
                      relative rounded-xl overflow-hidden font-bold text-xs sm:text-sm transition-all
                      ${
                        selected
                          ? 'bg-coral-accent text-white shadow-lg'
                          : 'bg-gray-100 dark:bg-[#2d1c48] text-gray-700 dark:text-gray-300'
                      }
                    `}
                  >
                    <motion.button
                      type="button"
                      role="tab"
                      aria-selected={selected}
                      className={`
                        w-full px-3 sm:px-4 pt-3 pb-2
                        focus:outline-none focus:ring-2 focus:ring-coral-accent focus:ring-inset
                        ${selected ? '' : 'hover:bg-coral-accent/10 dark:hover:bg-gray-700'}
                      `}
                      onClick={() => handleModeChange(tab.mode)}
                      whileTap={{ scale: 0.97 }}
                    >
                      <div className="flex flex-col items-center gap-1 leading-tight">
                        <Calendar className="w-4 h-4 shrink-0" />
                        {tab.mode.startsWith('eimaste-mesa') ? (
                          <span className="sm:hidden text-center text-[10px] leading-snug">
                            <span className="block">Είμαστε Μέσα</span>
                            <span className="block">
                              {tab.mode === 'eimaste-mesa-a'
                                ? 'Α Φάση'
                                : tab.mode === 'eimaste-mesa-b'
                                  ? 'Β Φάση'
                                  : 'Γ Φάση'}
                            </span>
                          </span>
                        ) : tab.mode.startsWith('trapeza') ? (
                          <span className="sm:hidden text-center text-[10px] leading-snug">
                            <span className="block">Τράπεζα Θεμάτων</span>
                            <span className="block">
                              {tab.mode === 'trapeza-thema-b' ? 'Θέμα Β' : 'Θέμα Δ'}
                            </span>
                          </span>
                        ) : tab.mode === 'askiseis-panellinies' ? (
                          <span className="sm:hidden text-center text-[10px] leading-snug">
                            <span className="block">Ασκήσεις από</span>
                            <span className="block">Πανελλήνιες</span>
                          </span>
                        ) : (
                          <span className="sm:hidden">{tab.mobileLabel}</span>
                        )}
                        <span className="hidden sm:inline">{tab.label}</span>
                        <span className="text-[10px] sm:text-xs opacity-75">({tab.count})</span>
                      </div>
                    </motion.button>
                    <button
                      type="button"
                      onClick={() => void handleDownloadAll(tab.mode)}
                      disabled={Boolean(downloadProgress)}
                      className={`
                        w-full flex items-center justify-center gap-1.5 px-2 py-1.5 text-[10px] sm:text-xs font-bold border-t
                        focus:outline-none focus:ring-2 focus:ring-coral-accent focus:ring-inset
                        disabled:opacity-60 disabled:cursor-not-allowed
                        ${
                          selected
                            ? 'border-white/25 hover:bg-white/15'
                            : 'border-black/10 dark:border-white/10 text-coral-accent hover:bg-coral-accent/10'
                        }
                      `}
                      aria-label={`Λήψη όλων των PDF: ${tab.label}`}
                    >
                      <Download className="w-3.5 h-3.5 shrink-0" />
                      {isDownloading
                        ? downloadProgress.phase === 'zip'
                          ? 'Zip…'
                          : `${downloadProgress.done}/${downloadProgress.total}`
                        : 'Λήψη όλων'}
                    </button>
                  </div>
                );
              })}
            </div>

            <div className="relative w-full md:w-64 shrink-0">
              <input
                type="text"
                placeholder={searchPlaceholder}
                aria-label={searchPlaceholder.replace(/\.\.\.$/, '')}
                value={searchQuery}
                onChange={handleSearchChange}
                className="w-full px-4 py-3 pl-11 pr-10 rounded-xl border-2 border-coral-accent/25 dark:border-white/15 focus:border-coral-accent focus:ring-2 focus:ring-coral-accent/25 outline-none transition-all bg-white dark:bg-[#2d1c48] text-gray-900 dark:text-white"
              />
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
                  aria-label="Καθαρισμός αναζήτησης"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          {downloadError && (
            <p className="mb-3 text-sm font-semibold text-coral-strong dark:text-coral-light">{downloadError}</p>
          )}

          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-sm">
            <div className="text-gray-600 dark:text-gray-400">
              {filteredItems.length === 1 ? 'Βρέθηκε' : 'Βρέθηκαν'}{' '}
              <span className="font-bold text-coral-accent dark:text-coral-light">
                {filteredItems.length}
              </span>{' '}
              {resultsLabel}
              {selectedItem && (
                <span className="ml-2">
                  • Επιλεγμένη:{' '}
                  <span className="font-bold text-coral-accent dark:text-coral-light">
                    {selectedItem.label}
                  </span>
                </span>
              )}
            </div>

            {selectedId && (
              <motion.button
                onClick={() => setSelectedId(null)}
                className="text-coral-accent hover:text-coral-strong dark:text-coral-light dark:hover:text-coral-light font-semibold flex items-center gap-1"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                whileHover={{ scale: 1.05 }}
              >
                <X className="w-4 h-4" />
                Καθαρισμός
              </motion.button>
            )}
          </div>
        </div>
      </div>

      {/* Topics Grid Section */}
      <div className="max-w-7xl mx-auto px-3 sm:px-6 py-6 sm:py-12">
        <AnimatePresence mode="wait">
          {filteredItems.length === 0 ? (
            <motion.div
              className="text-center py-20"
              key={`${mode}-empty`}
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
            >
              <div className="text-6xl mb-4">🔍</div>
              <h3 className="text-2xl font-bold text-gray-800 dark:text-white mb-2">
                Δεν βρέθηκαν αποτελέσματα
              </h3>
              <p className="text-gray-600 dark:text-gray-400 mb-4">
                Δοκίμασε να αλλάξεις την αναζήτησή σου
              </p>
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="px-6 py-3 bg-coral-accent text-white rounded-lg font-semibold hover:bg-coral-strong transition-colors"
                >
                  Καθαρισμός Αναζήτησης
                </button>
              )}
            </motion.div>
          ) : (
            <motion.div
              className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-7 gap-2 sm:gap-4"
              key={`${mode}-grid`}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
            >
              {filteredItems.map((item, index) => (
                <TopicCard
                  key={`${mode}-${item.id}`}
                  item={item}
                  mode={mode}
                  isSelected={selectedId === item.id}
                  onClick={() => handleItemClick(item.id)}
                  index={index}
                />
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* PDF Viewer Section */}
      <AnimatePresence>
        {selectedId && (
          <motion.div
            id="pdf-viewer"
            className="max-w-7xl mx-auto px-3 sm:px-6 pb-8 sm:pb-12 scroll-mt-20 sm:scroll-mt-24"
            initial={{ opacity: 0, y: 50 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 50 }}
            transition={{ type: 'spring', stiffness: 300, damping: 30 }}
          >
            <div className="bg-white dark:bg-[#2d1c48] rounded-b-3xl shadow-2xl overflow-hidden">
              <Palia
                pdfPath={selectedItem?.path ?? `/pdfs/${mode}/${selectedId}.pdf`}
                fileName={selectedItem?.path ? `${selectedItem.label}.pdf` : `${mode}-${selectedId}.pdf`}
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default PaliathemataPage;
