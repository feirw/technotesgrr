import { describe, expect, test } from 'bun:test';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { scoreSelectedAnswers } from './quizScore';

describe('scoreSelectedAnswers', () => {
  const questions = [
    { answers: [{ correct: false }, { correct: true }] },
    { answers: [{ correct: true }, { correct: false }] },
  ];

  test('counts only answered questions', () => {
    expect(scoreSelectedAnswers(questions, { 0: 1 })).toEqual({ correct: 1, total: 1 });
  });

  test('a wrong pick does not count as correct', () => {
    expect(scoreSelectedAnswers(questions, { 0: 0, 1: 1 })).toEqual({ correct: 0, total: 2 });
  });

  test('ignores an index that is not a question', () => {
    expect(scoreSelectedAnswers(questions, { 9: 0 })).toEqual({ correct: 0, total: 1 });
  });
});

describe('quiz bank', () => {
  const dir = join(import.meta.dir, '../data/quizzes');
  const files = readdirSync(dir).filter((name) => name.endsWith('.json'));

  test('every question has exactly one correct answer and an explanation', () => {
    const ids = new Set<string>();
    let count = 0;
    for (const file of files) {
      const questions = JSON.parse(readFileSync(join(dir, file), 'utf8')) as Array<{
        id: string;
        question: string;
        explanation?: string;
        answers: Array<{ text: string; correct: boolean }>;
      }>;
      for (const question of questions) {
        count += 1;
        const key = `${file}:${question.id}`;
        expect(ids.has(key)).toBe(false);
        ids.add(key);
        expect(question.question.trim().length).toBeGreaterThan(0);
        expect(question.answers.filter((answer) => answer.correct)).toHaveLength(1);
        expect(question.answers.every((answer) => answer.text.trim().length > 0)).toBe(true);
        expect((question.explanation ?? '').trim().length).toBeGreaterThan(20);
      }
    }
    expect(count).toBeGreaterThan(0);
  });
});
