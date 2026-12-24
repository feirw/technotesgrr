import { DEFAULT_OG_IMAGE_PATH } from '@/seo/siteMeta';
import { AUTH_STRINGS } from '@/data/authStrings';
import { findJuniorChapter, findJuniorGrade, findJuniorLevel } from '@/data/juniors';

export type BreadcrumbItem = {
  name: string;
  path: string;
};

export type PageSeo = {
  /** URL path key, e.g. `/quiz` */
  path: string;
  /** Stable slug for OG image filename (`/og/pages/{slug}.png`) */
  slug: string;
  title: string;
  description: string;
  ogTitle?: string;
  ogImage?: string;
  robots?: string;
  breadcrumbs?: BreadcrumbItem[];
  /** Include Course JSON-LD on this page */
  includeCourseSchema?: boolean;
  /** FAQPage JSON-LD source */
  faq?: 'home' | 'panellinies';
  noindex?: boolean;
};

const og = (slug: string) => `/og/pages/${slug}.png`;

/** Σελίδες auth: noindex, χωρίς breadcrumbs, default OG. */
const authSeo = (path: string, slug: string, title: string): Record<string, PageSeo> => ({
  [path]: {
    path,
    slug,
    title,
    description: AUTH_STRINGS.seo.description,
    ogImage: DEFAULT_OG_IMAGE_PATH,
    noindex: true,
    robots: 'noindex, nofollow',
  },
});

export const PAGE_SEO: Record<string, PageSeo> = {
  '/': {
    path: '/',
    slug: 'home',
    title: 'Πληροφορική Πανελλήνιες | Δωρεάν Quiz, Flashcards, Παλιά Θέματα',
    ogTitle: 'technotesgr',
    description:
      "Δωρεάν προετοιμασία Πανελληνίων Πληροφορικής: quiz, flashcards, δομές δεδομένων, αλγόριθμοι, παλιά θέματα, ασκήσεις και οπτικοποιήσεις για Γ' Λυκείου.",
    ogImage: '/og/default.png',
    includeCourseSchema: true,
    faq: 'home',
  },
  '/about': {
    path: '/about',
    slug: 'about',
    title: 'Σχετικά | Technotes | Quiz, Flashcards, Αλγόριθμοι',
    description:
      'Το Technotes είναι δωρεάν πλατφόρμα Πανελληνίων Πληροφορικής: quiz, flashcards, δομές δεδομένων, αλγόριθμοι, παλιά θέματα και ασκήσεις.',
    ogImage: og('about'),
    breadcrumbs: [
      { name: 'Αρχική', path: '/' },
      { name: 'Σχετικά', path: '/about' },
    ],
    includeCourseSchema: true,
  },
  '/privacy-policy': {
    path: '/privacy-policy',
    slug: 'privacy-policy',
    title: 'Όροι Χρήσης & Απόρρητο | Technotes',
    description:
      'Όροι χρήσης και πολιτική απορρήτου του technotes.gr. Πληροφορίες για cookies, δεδομένα χρηστών και υπηρεσίες προετοιμασίας Πληροφορικής.',
    ogImage: og('privacy-policy'),
    breadcrumbs: [
      { name: 'Αρχική', path: '/' },
      { name: 'Όροι & Απόρρητο', path: '/privacy-policy' },
    ],
  },
  '/data': {
    path: '/data',
    slug: 'data-protection',
    title: 'Προστασία Δεδομένων | Technotes',
    description:
      'Πολιτική προστασίας προσωπικών δεδομένων (GDPR) για την πλατφόρμα προετοιμασίας Πανελληνίων Πληροφορικής technotes.gr.',
    ogImage: og('data-protection'),
    breadcrumbs: [
      { name: 'Αρχική', path: '/' },
      { name: 'Προστασία Δεδομένων', path: '/data' },
    ],
  },
  '/gloglossa': {
    path: '/gloglossa',
    slug: 'gloglossa',
    title: 'Διερμηνευτής ΓΛΩΣΣΑΣ | Technotes',
    description:
      'Online διερμηνευτής ΓΛΩΣΣΑΣ και Ψευδογλώσσας για Πανελλήνιες Πληροφορικής (ΑΕΠΠ). Γράψε και εκτέλεσε κώδικα ΓΛΩΣΣΑΣ στον browser.',
    ogImage: og('gloglossa'),
    includeCourseSchema: true,
    breadcrumbs: [
      { name: 'Αρχική', path: '/' },
      { name: 'Διερμηνευτής ΓΛΩΣΣΑΣ', path: '/gloglossa' },
    ],
  },
  '/learn-glossa': {
    path: '/learn-glossa',
    slug: 'learn-glossa',
    title: 'Learn Glossa | Ασκήσεις ΓΛΩΣΣΑΣ ΑΕΠΠ',
    description:
      'Learn Glossa: ασκήσεις ΓΛΩΣΣΑΣ για Πανελλήνιες Πληροφορικής. Γράψε κώδικα, εκτέλεσέ τον και δες ποιες δοκιμές πέρασαν.',
    ogImage: '/og/default.png',
    includeCourseSchema: true,
    breadcrumbs: [
      { name: 'Αρχική', path: '/' },
      { name: 'Μάθε ΓΛΩΣΣΑ', path: '/learn-glossa' },
    ],
  },
  '/announcements': {
    path: '/announcements',
    slug: 'announcements',
    title: 'Ανακοινώσεις | Technotes Πληροφορική',
    description:
      'Νέα Technotes για Πανελλήνιες Πληροφορικής: quiz, flashcards, δομές δεδομένων, αλγόριθμοι, παλιά θέματα και εργαλεία μελέτης.',
    ogImage: og('announcements'),
    breadcrumbs: [
      { name: 'Αρχική', path: '/' },
      { name: 'Ανακοινώσεις', path: '/announcements' },
    ],
  },
  '/faq': {
    path: '/faq',
    slug: 'faq',
    title: 'FAQ Πανελληνίων Πληροφορικής | Technotes',
    description:
      'Συχνές ερωτήσεις για Πανελλήνιες Πληροφορικής: quiz, flashcards, δομές δεδομένων, αλγόριθμοι, παλιά θέματα και δωρεάν μελέτη στο Technotes.',
    ogImage: og('faq'),
    faq: 'panellinies',
    breadcrumbs: [
      { name: 'Αρχική', path: '/' },
      { name: 'FAQ', path: '/faq' },
    ],
  },
  '/proetoimasia': {
    path: '/proetoimasia',
    slug: 'proetoimasia',
    title: 'Προετοιμασία Πανελληνίων Πληροφορικής | Technotes',
    description:
      'Quiz, flashcards, παλιά θέματα, μεθοδολογίες, tracker ύλης και όλα τα εργαλεία μελέτης για Πανελλήνιες Πληροφορικής.',
    ogImage: '/og/default.png',
    includeCourseSchema: true,
    breadcrumbs: [
      { name: 'Αρχική', path: '/' },
      { name: 'Προετοιμασία', path: '/proetoimasia' },
    ],
  },
  '/quiz': {
    path: '/quiz',
    slug: 'quiz',
    title: 'Quiz Πληροφορικής Πανελληνίων | Technotes',
    description:
      'Δωρεάν quiz Πληροφορικής Πανελληνίων: θεωρία, αλγόριθμοι, δομές δεδομένων και ερωτήσεις ανά κεφάλαιο με άμεση ανατροφοδότηση.',
    ogImage: og('quiz'),
    includeCourseSchema: true,
    breadcrumbs: [
      { name: 'Αρχική', path: '/' },
      { name: 'Quiz', path: '/quiz' },
    ],
  },
  '/flashcards': {
    path: '/flashcards',
    slug: 'flashcards',
    title: 'Flashcards Πληροφορικής | Πανελλήνιες',
    description:
      'Flashcards Πληροφορικής για Πανελλήνιες: έννοιες, ορισμοί, αλγόριθμοι και δομές δεδομένων για γρήγορη επανάληψη θεωρίας.',
    ogImage: og('flashcards'),
    includeCourseSchema: true,
    breadcrumbs: [
      { name: 'Αρχική', path: '/' },
      { name: 'Flashcards', path: '/flashcards' },
    ],
  },
  '/leaderboard': {
    path: '/leaderboard',
    slug: 'leaderboard',
    title: 'Κατάταξη Quiz | Technotes Πληροφορική',
    description:
      'Δες την κατάταξη μαθητών στο quiz Πληροφορικής. Κάνε προετοιμασία Πανελληνίων και μέτρησε την πρόοδό σου με το Technotes.',
    ogImage: og('leaderboard'),
    breadcrumbs: [
      { name: 'Αρχική', path: '/' },
      { name: 'Κατάταξη', path: '/leaderboard' },
    ],
  },
  '/algorithms': {
    path: '/algorithms',
    slug: 'algorithms',
    title: 'Αλγόριθμοι Πανελληνίων | Technotes',
    description:
      'Οπτικοποίηση αλγορίθμων για Πανελλήνιες Πληροφορικής: φυσαλίδα, επιλογή, σειριακή και δυαδική αναζήτηση, βήμα-βήμα.',
    ogImage: og('algorithms'),
    includeCourseSchema: true,
    breadcrumbs: [
      { name: 'Αρχική', path: '/' },
      { name: 'Αλγόριθμοι', path: '/algorithms' },
    ],
  },
  '/domes-dedomenon': {
    path: '/domes-dedomenon',
    slug: 'domes-dedomenon',
    title: 'Δομές Δεδομένων Visualizer | Technotes',
    description:
      'Διαδραστικός οπτικοποιητής δομών δεδομένων: δέντρα, λίστες, στοίβα, ουρά και γράφοι με animations, learning mode και παραγωγή κώδικα.',
    ogImage: og('domes-dedomenon'),
    includeCourseSchema: true,
    breadcrumbs: [
      { name: 'Αρχική', path: '/' },
      { name: 'Δομές Δεδομένων', path: '/domes-dedomenon' },
    ],
  },
  '/paliathemata': {
    path: '/paliathemata',
    slug: 'paliathemata',
    title: 'Παλιά Θέματα Πληροφορικής | Πανελλήνιες',
    description:
      "Παλιά θέματα Πανελληνίων Πληροφορικής με λύσεις: θεωρία, αλγόριθμοι, δομές δεδομένων και ασκήσεις για Γ' Λυκείου.",
    ogImage: og('paliathemata'),
    includeCourseSchema: true,
    breadcrumbs: [
      { name: 'Αρχική', path: '/' },
      { name: 'Παλιά Θέματα', path: '/paliathemata' },
    ],
  },
  '/prosanatolismos': {
    path: '/prosanatolismos',
    slug: 'prosanatolismos',
    title: 'Προσανατολισμός Σχολών | 4ο Πεδίο',
    description:
      'Βρες σχολές 4ου επιστημονικού πεδίου (Πληροφορική): προσανατολισμός τμημάτων, πανεπιστήμια και κατευθύνσεις για Πανελλήνιες 2026.',
    ogImage: og('prosanatolismos'),
    breadcrumbs: [
      { name: 'Αρχική', path: '/' },
      { name: 'Προσανατολισμός', path: '/prosanatolismos' },
    ],
  },
  '/prosanatolismos-pliroforikis': {
    path: '/prosanatolismos-pliroforikis',
    slug: 'prosanatolismos-pliroforikis',
    title: 'Προσανατολισμός Πληροφορικής | CS Career Path',
    description:
      'Τεστ καριέρας πληροφορικής: δες ποιες από τις 12 tech κατευθύνσεις σου ταιριάζουν και πάρε roadmap για να ξεκινήσεις.',
    ogImage: og('prosanatolismos-pliroforikis'),
    breadcrumbs: [
      { name: 'Αρχική', path: '/' },
      { name: 'Προσανατολισμός Πληροφορικής', path: '/prosanatolismos-pliroforikis' },
    ],
  },
  '/study-timer': {
    path: '/study-timer',
    slug: 'study-timer',
    title: 'Χρονόμετρο Μελέτης | Technotes',
    description:
      'Χρονόμετρο μελέτης για τις Πανελλήνιες Πληροφορικής. Ξεκινάει από το 0 και κρατάει τον σημερινό χρόνο διαβάσματος.',
    ogImage: og('study-timer'),
    breadcrumbs: [
      { name: 'Αρχική', path: '/' },
      { name: 'Χρονόμετρο Μελέτης', path: '/study-timer' },
    ],
  },
  '/planner-2027': {
    path: '/planner-2027',
    slug: 'planner-2027',
    title: 'Annual Planner 2027 | Technotes',
    description:
      'Ψηφιακό planner για το 2027 με στόχους, study planner, habit tracker και ειδική ενότητα για τις Πανελλήνιες 2027.',
    ogImage: DEFAULT_OG_IMAGE_PATH,
    breadcrumbs: [
      { name: 'Αρχική', path: '/' },
      { name: 'Planner 2027', path: '/planner-2027' },
    ],
  },
  '/sxoles': {
    path: '/sxoles',
    slug: 'sxoles',
    title: 'Σχολές 4ου Πεδίου | Πληροφορική Πανελλήνιες',
    description:
      'Λίστα σχολών 4ου επιστημονικού πεδίου με βάσεις 2025, ΕΒΕ, κατηγορίες και σύγκριση προγραμμάτων σπουδών.',
    ogImage: og('sxoles'),
    breadcrumbs: [
      { name: 'Αρχική', path: '/' },
      { name: 'Σχολές', path: '/sxoles' },
    ],
  },
  '/progress-tracker': {
    path: '/progress-tracker',
    slug: 'progress-tracker',
    title: 'Progress Tracker | Technotes Πληροφορική',
    description:
      'Παρακολούθησε την πρόοδό σου στην Πληροφορική Πανελληνίων: quiz, flashcards, θεματικές ενότητες και στόχους προετοιμασίας.',
    ogImage: og('progress-tracker'),
    breadcrumbs: [
      { name: 'Αρχική', path: '/' },
      { name: 'Παρακολούθηση ύλης', path: '/progress-tracker' },
    ],
  },
  '/online-mathimata': {
    path: '/online-mathimata',
    slug: 'online-mathimata',
    title: 'Online Μαθήματα Πληροφορικής | Πανελλήνιες',
    description:
      'Σειρά βιντεομαθημάτων Πληροφορικής για Πανελλήνιες: ανάλυση προβλήματος, ΓΛΩΣΣΑ, δομές επιλογής και επανάληψης, πίνακες και υποπρογράμματα.',
    ogImage: og('online-mathimata'),
    includeCourseSchema: true,
    breadcrumbs: [
      { name: 'Αρχική', path: '/' },
      { name: 'Online Μαθήματα', path: '/online-mathimata' },
    ],
  },
  '/technotes-jump': {
    path: '/technotes-jump',
    slug: 'technotes-jump',
    title: 'Technotes Jump | Μικρό διάλειμμα',
    description:
      'Technotes Jump: πήδα τα εμπόδια, μάζεψε καρδούλες και κάνε ένα μικρό διάλειμμα από το διάβασμα.',
    ogImage: '/images/jump/technotes-jump-preview.jpg',
    breadcrumbs: [
      { name: 'Αρχική', path: '/' },
      { name: 'technotes jump', path: '/technotes-jump' },
    ],
  },
  '/community': {
    path: '/community',
    slug: 'community',
    title: 'Community | 1ο Technotes Meetup | 7 Δεκεμβρίου',
    description:
      '1ο Technotes Meetup στις 7 Δεκεμβρίου στο Sui Hub Athens. Γνώρισε νέους ανθρώπους, συζήτησε για καριέρα, διάβασμα και τεχνητή νοημοσύνη.',
    ogImage: '/images/photos/technotes-meetup.png',
    breadcrumbs: [
      { name: 'Αρχική', path: '/' },
      { name: 'Community', path: '/community' },
    ],
  },
  '/askiseis': {
    path: '/askiseis',
    slug: 'askiseis',
    title: 'Ασκήσεις Πληροφορικής | Πανελλήνιες',
    description:
      "Ασκήσεις Πληροφορικής Γ' Λυκείου για Πανελλήνιες: θέματα Γ σε ΓΛΩΣΣΑ, με εκφώνηση σε PDF.",
    ogImage: '/og/default.png',
    includeCourseSchema: true,
    breadcrumbs: [
      { name: 'Αρχική', path: '/' },
      { name: 'Προετοιμασία', path: '/proetoimasia' },
      { name: 'Ασκήσεις', path: '/askiseis' },
    ],
  },
  '/methodologies': {
    path: '/methodologies',
    slug: 'methodologies',
    title: 'Μεθοδολογίες Πληροφορικής | Πανελλήνιες',
    description:
      'Μεθοδολογίες Πληροφορικής Πανελληνίων: αλγόριθμοι, δομές δεδομένων, ασκήσεις και τεχνικές επίλυσης ανά ενότητα.',
    ogImage: og('methodologies'),
    includeCourseSchema: true,
    breadcrumbs: [
      { name: 'Αρχική', path: '/' },
      { name: 'Μεθοδολογίες', path: '/methodologies' },
    ],
  },
  '/syntelestes-sxolon': {
    path: '/syntelestes-sxolon',
    slug: 'syntelestes-sxolon',
    title: 'Συντελεστές Σχολών 2026 | 4ο Πεδίο',
    description:
      'Συντελεστές βαθμών 2026 για σχολές 4ου επιστημονικού πεδίου. Υπολόγισε μόρια Πανελληνίων Πληροφορικής και σύγκρινε τμήματα.',
    ogImage: og('syntelestes-sxolon'),
    breadcrumbs: [
      { name: 'Αρχική', path: '/' },
      { name: 'Συντελεστές Σχολών', path: '/syntelestes-sxolon' },
    ],
  },
  '/saek': {
    path: '/saek',
    slug: 'saek',
    title: 'ΣΑΕΚ ΔΥΠΑ | Σχολές Ανώτερης Επαγγελματικής Κατάρτισης',
    description:
      'ΣΑΕΚ ΔΥΠΑ: δωρεάν Σχολές Ανώτερης Επαγγελματικής Κατάρτισης με ειδικότητες αιχμής και πρακτική άσκηση. Δες όλες τις σχολές και ειδικότητες.',
    ogImage: og('saek'),
    breadcrumbs: [
      { name: 'Αρχική', path: '/' },
      { name: 'ΣΑΕΚ', path: '/saek' },
    ],
  },
  '/alla-mathimata/aoth': {
    path: '/alla-mathimata/aoth',
    slug: 'aoth',
    title: 'ΑΟΘ σε ερωτήσεις και απαντήσεις | Technotes',
    description:
      "Αρχές Οικονομικής Θεωρίας Γ' Λυκείου: η εξεταστέα ύλη σε ερωτήσεις και απαντήσεις, με διαδραστικά γραφήματα, Σ/Λ και θέματα εξετάσεων.",
    ogImage: DEFAULT_OG_IMAGE_PATH,
    breadcrumbs: [
      { name: 'Αρχική', path: '/' },
      { name: 'ΑΟΘ', path: '/alla-mathimata/aoth' },
    ],
  },
  '/alla-mathimata/algebra-gymnasiou': {
    path: '/alla-mathimata/algebra-gymnasiou',
    slug: 'algebra-gymnasiou',
    title: 'Άλγεβρα Γυμνασίου σε ερωτήσεις και απαντήσεις | Technotes',
    description:
      'Άλγεβρα Α\', Β\' και Γ\' Γυμνασίου σε ερωτήσεις και απαντήσεις, με διαδραστικά, Σ/Λ και λυμένες ασκήσεις.',
    ogImage: DEFAULT_OG_IMAGE_PATH,
    breadcrumbs: [
      { name: 'Αρχική', path: '/' },
      { name: 'For Juniors', path: '/for-juniors' },
      { name: 'Άλγεβρα Γυμνασίου', path: '/alla-mathimata/algebra-gymnasiou' },
    ],
  },
  '/vivlia': {
    path: '/vivlia',
    slug: 'vivlia',
    title: 'Σχολικά Βιβλία Πληροφορικής | Technotes',
    description:
      "Σχολικά βιβλία ΑΕΠΠ και Πληροφορικής Γ' Λυκείου σε online προβολή: βιβλίο μαθητή, συμπληρωματικό υλικό και εξεταστέα ύλη 2027.",
    ogImage: og('vivlia'),
    breadcrumbs: [
      { name: 'Αρχική', path: '/' },
      { name: 'Σχολικά βιβλία', path: '/vivlia' },
    ],
  },
  '/ypologismos-morion': {
    path: '/ypologismos-morion',
    slug: 'ypologismos-morion',
    title: 'Υπολογισμός Μορίων | 4ο Πεδίο Πανελλήνιες',
    description:
      'Υπολόγισε τα μόριά σου για σχολές 4ου επιστημονικού πεδίου με βάση τους συντελεστές και τους βαθμούς σου στα Πανελλήνια εξεταζόμενα μαθήματα.',
    ogImage: og('ypologismos-morion'),
    breadcrumbs: [
      { name: 'Αρχική', path: '/' },
      { name: 'Υπολογισμός Μορίων', path: '/ypologismos-morion' },
    ],
  },
  '/mixanografiko': {
    path: '/mixanografiko',
    slug: 'mixanografiko',
    title: 'Μηχανογραφικό (Πρόβα) | 4ο Πεδίο',
    description:
      'Φτιάξε πρόβα μηχανογραφικού για σχολές 4ου επιστημονικού πεδίου: σειρά προτίμησης, μόρια και βάσεις εισαγωγής.',
    ogImage: og('mixanografiko'),
    breadcrumbs: [
      { name: 'Αρχική', path: '/' },
      { name: 'Μηχανογραφικό', path: '/mixanografiko' },
    ],
  },
  '/antistoixies-sxolon': {
    path: '/antistoixies-sxolon',
    slug: 'antistoixies-sxolon',
    title: 'Αντιστοιχίες Σχολών | 4ο Πεδίο',
    description:
      'Επίσημος πίνακας αντίστοιχων τμημάτων ΑΕΙ 4ου επιστημονικού πεδίου: ποια τμήματα θεωρούνται «αντίστοιχα» μεταξύ τους.',
    ogImage: og('antistoixies-sxolon'),
    breadcrumbs: [
      { name: 'Αρχική', path: '/' },
      { name: 'Αντιστοιχίες Σχολών', path: '/antistoixies-sxolon' },
    ],
  },
  '/meteggrafes': {
    path: '/meteggrafes',
    slug: 'meteggrafes',
    title: 'Μετεγγραφές Φοιτητών | Προϋποθέσεις & Μόρια',
    description:
      'Προϋποθέσεις και μοριοδότηση μετεγγραφών φοιτητών ΑΕΙ: οικογενειακό εισόδημα, αδέλφια σε άλλη πόλη και λοιπά κριτήρια.',
    ogImage: og('meteggrafes'),
    breadcrumbs: [
      { name: 'Αρχική', path: '/' },
      { name: 'Μετεγγραφές', path: '/meteggrafes' },
    ],
  },
  '/sygkrisi-mathimaton': {
    path: '/sygkrisi-mathimaton',
    slug: 'sygkrisi-mathimaton',
    title: 'Σύγκριση Μαθημάτων Σχολών | Technotes',
    description:
      'Σύγκριση εξεταζόμενων μαθημάτων και προγραμμάτων σπουδών σχολών 4ου επιστημονικού πεδίου.',
    ogImage: og('sygkrisi-mathimaton'),
    noindex: true,
  },
  '/for-juniors': {
    path: '/for-juniors',
    slug: 'for-juniors',
    title: 'For Juniors | Πληροφορική Γυμνασίου και Λυκείου',
    description: 'Πληροφορική για γυμνάσιο και λύκειο, χωρισμένη σε τάξεις και κεφάλαια.',
    ogImage: DEFAULT_OG_IMAGE_PATH,
    breadcrumbs: [
      { name: 'Αρχική', path: '/' },
      { name: 'For Juniors', path: '/for-juniors' },
    ],
  },
  '/for-juniors/gymnasio': {
    path: '/for-juniors/gymnasio',
    slug: 'for-juniors-gymnasio',
    title: 'Γυμνάσιο | For Juniors | Technotes',
    description: 'Πληροφορική Α΄, Β΄ και Γ΄ γυμνασίου.',
    ogImage: DEFAULT_OG_IMAGE_PATH,
  },
  '/for-juniors/lykeio': {
    path: '/for-juniors/lykeio',
    slug: 'for-juniors-lykeio',
    title: 'Λύκειο | For Juniors | Technotes',
    description: 'Πληροφορική Α΄, Β΄ και Γ΄ λυκείου.',
    ogImage: DEFAULT_OG_IMAGE_PATH,
  },
  ...authSeo('/login', 'login', AUTH_STRINGS.seo.login),
  ...authSeo('/signup', 'signup', AUTH_STRINGS.seo.signup),
  ...authSeo('/forgot-password', 'forgot-password', AUTH_STRINGS.seo.forgot),
  ...authSeo('/reset-password', 'reset-password', AUTH_STRINGS.seo.reset),
  ...authSeo('/verify-email', 'verify-email', AUTH_STRINGS.seo.verifyEmail),
  ...authSeo('/verify-otp', 'verify-otp', AUTH_STRINGS.seo.otp),
  ...authSeo('/account', 'account', AUTH_STRINGS.seo.account),
  ...authSeo('/newsletter/confirm', 'newsletter-confirm', 'Επιβεβαίωση newsletter | Technotes'),
  ...authSeo(
    '/newsletter/unsubscribe',
    'newsletter-unsubscribe',
    'Διαγραφή από το newsletter | Technotes'
  ),
  ...authSeo('/newsletter-admin', 'newsletter-admin', 'Newsletter | Technotes'),
};

/** Εργαλεία προετοιμασίας και σχολών: δεν μπαίνουν στο sitemap. */
const LOGIN_ONLY_PATHS = [
  '/gloglossa',
  '/learn-glossa',
  '/vivlia',
  '/proetoimasia',
  '/quiz',
  '/flashcards',
  '/leaderboard',
  '/algorithms',
  '/domes-dedomenon',
  '/paliathemata',
  '/prosanatolismos',
  '/prosanatolismos-pliroforikis',
  '/study-timer',
  '/planner-2027',
  '/sxoles',
  '/progress-tracker',
  '/online-mathimata',
  '/askiseis',
  '/alla-mathimata/aoth',
  '/alla-mathimata/algebra-gymnasiou',
  '/methodologies',
  '/syntelestes-sxolon',
  '/saek',
  '/ypologismos-morion',
  '/mixanografiko',
  '/antistoixies-sxolon',
  '/meteggrafes',
  '/sygkrisi-mathimaton',
  '/for-juniors',
  '/for-juniors/gymnasio',
  '/for-juniors/lykeio',
];

for (const path of LOGIN_ONLY_PATHS) {
  const page = PAGE_SEO[path];
  if (!page) continue;
  page.noindex = true;
  page.robots = 'noindex, nofollow';
}

export const NOT_FOUND_SEO: PageSeo = {
  path: '/404',
  slug: '404',
  title: '404 | Η σελίδα δεν βρέθηκε | Technotes',
  description:
    'Η σελίδα που ζητήσατε δεν υπάρχει. Επιστρέψτε στην αρχική για προετοιμασία Πανελληνίων Πληροφορικής με το Technotes.',
  ogImage: DEFAULT_OG_IMAGE_PATH,
  noindex: true,
  robots: 'noindex, follow',
};

export function normalizePathname(pathname: string): string {
  if (!pathname || pathname === '/') return '/';
  return pathname.endsWith('/') ? pathname.slice(0, -1) : pathname;
}

function juniorSeo(path: string): PageSeo | null {
  const parts = path.split('/').filter(Boolean);
  if (parts[0] !== 'for-juniors') return null;
  const base = PAGE_SEO['/for-juniors'];
  if (!base || parts.length <= 2) return PAGE_SEO[path] ?? base ?? null;
  const level = findJuniorLevel(parts[1]);
  if (!level) return { ...base, path, title: 'For Juniors | Technotes' };
  const grade = findJuniorGrade(level, parts[2]);
  if (!grade) return { ...base, path, title: `${level.title} | For Juniors | Technotes` };
  const chapter = parts[3] ? findJuniorChapter(grade, parts[3]) : null;
  const name = chapter?.title ?? grade.title;
  return {
    ...base,
    path,
    title: `${name} | For Juniors | Technotes`,
    description: `${name}. Πληροφορική για ${level.title.toLowerCase()}.`,
    breadcrumbs: [
      { name: 'Αρχική', path: '/' },
      { name: 'For Juniors', path: '/for-juniors' },
      { name: level.title, path: `/for-juniors/${level.id}` },
      { name: grade.title, path: `/for-juniors/${level.id}/${grade.id}` },
      ...(chapter
        ? [{ name: chapter.title, path: `/for-juniors/${level.id}/${grade.id}/${chapter.slug}` }]
        : []),
    ],
  };
}

export function getSeoForPathname(pathname: string): PageSeo {
  const path = normalizePathname(pathname);
  if (path.startsWith('/for-juniors')) return juniorSeo(path) ?? NOT_FOUND_SEO;
  return PAGE_SEO[path] ?? NOT_FOUND_SEO;
}

/** Public indexable routes for sitemap generation. */
export const SITEMAP_PATHS = Object.values(PAGE_SEO)
  .filter((page) => !page.noindex)
  .map((page) => page.path);

export const ALL_OG_PAGES = [...Object.values(PAGE_SEO), NOT_FOUND_SEO];
