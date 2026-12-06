export interface ScoredAnswer {
  correct?: boolean;
}

export interface ScoredQuestion {
  answers?: ScoredAnswer[];
}

/** Σκορ από τις απαντήσεις που έχουν ήδη δοθεί. Το total είναι πόσες απαντήθηκαν, όχι όλο το quiz. */
export function scoreSelectedAnswers(
  questions: ScoredQuestion[],
  selected: Record<number, number>
): { correct: number; total: number } {
  let correct = 0;
  const entries = Object.entries(selected);
  for (const [qIdxStr, ansIdx] of entries) {
    const qIdx = Number(qIdxStr);
    if (!Number.isInteger(qIdx)) continue;
    if (questions[qIdx]?.answers?.[ansIdx]?.correct) correct += 1;
  }
  return { correct, total: entries.length };
}
