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
  chapters: JuniorChapter[];
};

export type JuniorLevelId = 'gymnasio' | 'lykeio';

export type JuniorLevel = {
  id: JuniorLevelId;
  title: string;
  description: string;
  grades: JuniorGrade[];
};

function emptyGrades(levelLabel: string): JuniorGrade[] {
  return [
    { id: 'a', title: `Α' ${levelLabel}`, chapters: [] },
    { id: 'b', title: `Β' ${levelLabel}`, chapters: [] },
    { id: 'c', title: `Γ' ${levelLabel}`, chapters: [] },
  ];
}

export const JUNIOR_LEVELS: JuniorLevel[] = [
  {
    id: 'gymnasio',
    title: 'Γυμνάσιο',
    description: 'Πληροφορική για τις τρεις τάξεις του γυμνασίου.',
    grades: emptyGrades('Γυμνασίου'),
  },
  {
    id: 'lykeio',
    title: 'Λύκειο',
    description: 'Πληροφορική για τις τρεις τάξεις του λυκείου.',
    grades: emptyGrades('Λυκείου'),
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
