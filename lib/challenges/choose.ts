import type { Challenge, ChallengeType } from '../types';

export const MAX_CHALLENGES = 3;
const PLACES = ['1st', '2nd', '3rd'];

/** When a challenge comes, or undefined if it is not chosen */
export function placeOf(chosen: Challenge[], type: ChallengeType): string | undefined {
  return PLACES[chosen.findIndex((challenge) => challenge.type === type)];
}

/**
 * Adds a challenge at the end, or takes it out. The order is changed by taking one out and adding it
 * again, so it gets back what was set for it before.
 */
export function toggleChallenge(
  chosen: Challenge[],
  type: ChallengeType,
  before: Challenge[] = []
): Challenge[] {
  if (placeOf(chosen, type)) return chosen.filter((challenge) => challenge.type !== type);
  if (chosen.length >= MAX_CHALLENGES) return chosen;

  const known = before.find((challenge) => challenge.type === type);
  return [...chosen, known ?? { type, level: 'easy', targetIds: [] }];
}
