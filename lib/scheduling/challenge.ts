import type { ChallengeResult } from '../types';

/** There was progress in the challenge, so the alarm waits the full time again. */
export declare function giveMoreTime(alarmId: string): Promise<void>;

/**
 * A challenge is finished. The last one ends the alarm and leaves the screen.
 *
 * @param number - Which one, counting from 0
 * @param result - For the wake log (iOS)
 */
export declare function finishChallenge(
  alarmId: string,
  number: number,
  isLast: boolean,
  result: ChallengeResult
): Promise<void>;
