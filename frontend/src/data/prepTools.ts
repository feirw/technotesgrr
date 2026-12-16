import { MENU_ICONS } from '@/data/menuIcons';

export type PrepTool = {
  to: string;
  label: string;
  iconSrc: string;
};

export const PREP_TOOLS: PrepTool[] = [
  { to: '/online-mathimata', label: 'Online Μαθήματα', iconSrc: MENU_ICONS.onlineLessons },
  { to: '/planner-2027', label: 'Planner 2027', iconSrc: MENU_ICONS.planner2027 },
  { to: '/methodologies', label: 'Μεθοδολογίες', iconSrc: MENU_ICONS.methodologies },
  { to: '/quiz', label: 'Quiz', iconSrc: MENU_ICONS.quiz },
  { to: '/flashcards', label: 'Flashcards', iconSrc: MENU_ICONS.flashcards },
  { to: '/paliathemata', label: 'Παλιά Θέματα', iconSrc: MENU_ICONS.paliathemata },
  { to: '/askiseis', label: 'Ασκήσεις', iconSrc: MENU_ICONS.askiseis },
  { to: '/algorithms', label: 'Αλγόριθμοι', iconSrc: MENU_ICONS.algorithms },
  { to: '/domes-dedomenon', label: 'Δομές Δεδομένων', iconSrc: MENU_ICONS.dataStructures },
  { to: '/study-timer', label: 'Χρονόμετρο μελέτης', iconSrc: MENU_ICONS.studyTimer },
  { to: '/progress-tracker', label: 'Παρακολούθηση ύλης', iconSrc: MENU_ICONS.progressTracker },
  { to: '/vivlia', label: 'Σχολικά βιβλία', iconSrc: MENU_ICONS.vivlia },
];
