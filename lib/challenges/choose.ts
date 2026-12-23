import type { Challenge, ChallengeType } from '../types';

export const PLACES = ['1st', '2nd', '3rd'];
export const MAX_CHALLENGES = PLACES.length;

/** When a challenge comes, or undefined if the alarm does not have it */
export function placeOf(chosen: Challenge[], type: ChallengeType): string | undefined {
  return PLACES[chosen.findIndex((challenge) => challenge.type === type)];
}

export const removeChallenge = (chosen: Challenge[], type: ChallengeType) =>
  chosen.filter((challenge) => challenge.type !== type);

/** Adds, changes or moves a challenge. Places count from 0. */
export const putChallenge = (chosen: Challenge[], challenge: Challenge, place: number) =>
  removeChallenge(chosen, challenge.type).toSpliced(place, 0, challenge);
