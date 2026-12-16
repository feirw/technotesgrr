/** Τα μαθήματα της ύλης Πληροφορικής. Κοινά για την Παρακολούθηση ύλης και το Planner 2027. */

export type Lesson = {
  id: number;
  title: string;
};

export type ProgressMap = Record<number, boolean> & { v?: 2 | 3 };

export const SYLLABUS_STORAGE_KEY = 'syllabusProgress:v1';

export const LESSONS: Lesson[] = [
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

export function withCurrentLessons(saved: ProgressMap): ProgressMap {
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
