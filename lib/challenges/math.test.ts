import type { ChallengeLevel } from '../types';
import { createSums, SUMS_INSTEAD, SUMS_PER_CHALLENGE } from './math';

const LEVELS: ChallengeLevel[] = ['easy', 'medium', 'hard'];

/** Many rounds, so that a rare bad sum shows up */
const many = (level: ChallengeLevel) => Array.from({ length: 500 }, () => createSums(level)).flat();

/** Works out the text itself, instead of trusting the generator */
function solve(text: string): number {
  const [a, sign, b, plus, c] = text.split(' ');
  const first = sign === '×' ? Number(a) * Number(b) : Number(a) + Number(b);
  return plus ? first + Number(c) : first;
}

test.each(LEVELS)('%s sums have the right answer, which fits the answer line', (level) => {
  for (const { text, answer } of many(level)) {
    expect(answer).toBe(solve(text));
    expect(answer).toBeGreaterThan(9);
    expect(answer).toBeLessThan(200);
  }
});

test('VoiceOver gets words instead of signs', () => {
  for (const { spoken } of many('hard')) expect(spoken).toMatch(/^\d+ times \d+ plus \d+$/);
});

test('easy and medium sums always carry, or they need no thinking', () => {
  for (const { text } of [...many('easy'), ...many('medium')]) {
    const [a, , b] = text.split(' ').map(Number);
    expect((a % 10) + (b % 10)).toBeGreaterThanOrEqual(10);
  }
});

test('no sum comes twice in one challenge', () => {
  for (const level of LEVELS) {
    for (let round = 0; round < 500; round++) {
      const sums = createSums(level).map(({ text }) => text);
      expect(new Set(sums).size).toBe(SUMS_PER_CHALLENGE);
    }
  }
});

test('sums in place of a challenge that cannot be done are the longer way out', () => {
  expect(SUMS_INSTEAD).toBeGreaterThan(SUMS_PER_CHALLENGE);
  const sums = createSums('medium', SUMS_INSTEAD).map(({ text }) => text);
  expect(new Set(sums).size).toBe(SUMS_INSTEAD);
});
