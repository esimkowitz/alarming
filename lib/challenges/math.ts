import type { ChallengeLevel } from '../types';

export const SUMS_PER_CHALLENGE = 3;

export interface Sum {
  text: string;
  /** For VoiceOver */
  spoken: string;
  answer: number;
}

const between = (low: number, high: number) => low + Math.floor(Math.random() * (high - low + 1));

/** Two last digits that carry when added, or the sum needs no thinking */
function carryingDigits(): [number, number] {
  const first = between(1, 9);
  return [first, between(Math.max(2, 10 - first), 9)];
}

const MAKE: Record<ChallengeLevel, () => Sum> = {
  easy: () => {
    const [digit, b] = carryingDigits();
    return plus(between(1, 4) * 10 + digit, b);
  },
  medium: () => {
    const [first, second] = carryingDigits();
    return plus(between(1, 5) * 10 + first, between(1, 5) * 10 + second);
  },
  hard: () => {
    const [a, b, c] = [between(3, 9), between(3, 9), between(11, 49)];
    return { text: `${a} × ${b} + ${c}`, spoken: `${a} times ${b} plus ${c}`, answer: a * b + c };
  },
};

const plus = (a: number, b: number): Sum => ({
  text: `${a} + ${b}`,
  spoken: `${a} plus ${b}`,
  answer: a + b,
});

/** The sums of one challenge, all different. */
export function createSums(level: ChallengeLevel): Sum[] {
  const sums = new Map<string, Sum>();
  while (sums.size < SUMS_PER_CHALLENGE) {
    const sum = MAKE[level]();
    sums.set(sum.text, sum);
  }
  return [...sums.values()];
}
