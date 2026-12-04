/** Πληροφορική για μικρότερες τάξεις. Το περιεχόμενο προστίθεται εδώ, χωρίς αλλαγή στα components. */

export type JuniorBlock =
  | { type: 'heading'; text: string }
  | { type: 'paragraph'; text: string };

export type JuniorChapter = {
  slug: string;
  title: string;
  /** Προαιρετικός σύνδεσμος σε υπάρχον quiz, π.χ. `/quiz`. */
  quizPath?: string;
  blocks: JuniorBlock[];
};

export type JuniorGradeId = 'a' | 'b' | 'c';

export type JuniorGrade = {
  id: JuniorGradeId;
  title: string;
  /** Προαιρετικό PDF σημειώσεων, π.χ. `/pdfs/juniors/pliroforiki-a-gymnasiou.pdf`. */
  notesPdf?: string;
  chapters: JuniorChapter[];
};

export type JuniorLevelId = 'gymnasio' | 'lykeio';

export type JuniorLevel = {
  id: JuniorLevelId;
  title: string;
  description: string;
  grades: JuniorGrade[];
};

export const JUNIOR_LEVELS: JuniorLevel[] = [
  {
    id: 'gymnasio',
    title: 'Γυμνάσιο',
    description: 'Πληροφορική για τις τρεις τάξεις του γυμνασίου.',
    grades: [
      {
        id: 'a',
        title: "Α' Γυμνασίου",
        notesPdf: '/pdfs/juniors/pliroforiki-a-gymnasiou.pdf',
        chapters: [],
      },
      {
        id: 'b',
        title: "Β' Γυμνασίου",
        notesPdf: '/pdfs/juniors/pliroforiki-b-gymnasiou.pdf',
        chapters: [],
      },
      {
        id: 'c',
        title: "Γ' Γυμνασίου",
        notesPdf: '/pdfs/juniors/pliroforiki-c-gymnasiou.pdf',
        chapters: [],
      },
    ],
  },
  {
    id: 'lykeio',
    title: 'Λύκειο',
    description: 'Εφαρμογές Πληροφορικής για την Α΄ Λυκείου.',
    grades: [
      {
        id: 'a',
        title: "Α' Λυκείου",
        notesPdf: '/pdfs/juniors/efarmoges-pliroforikis-a-lykeiou.pdf',
        chapters: [],
      },
    ],
  },
];

export function findJuniorLevel(id: string | undefined): JuniorLevel | null {
  return JUNIOR_LEVELS.find((level) => level.id === id) ?? null;
}

export function findJuniorGrade(level: JuniorLevel, id: string | undefined): JuniorGrade | null {
  return level.grades.find((grade) => grade.id === id) ?? null;
}

export function findJuniorChapter(grade: JuniorGrade, slug: string | undefined): JuniorChapter | null {
  return grade.chapters.find((chapter) => chapter.slug === slug) ?? null;
}
