import * as ExpoAlarm from 'expo-alarm';

import type { ChallengeResult } from '../types';

// The native engine keeps count, and useAlarmRouting follows it

/** There was progress in the challenge, so the alarm waits the full time again. */
export async function giveMoreTime(alarmId: string): Promise<void> {
  await ExpoAlarm.extendChallengeDeadline(alarmId);
}

/**
 * A challenge is finished. The last one ends the alarm.
 *
 * @param number - Which one, counting from 0
 * @param result - For the wake log
 */
export async function finishChallenge(
  alarmId: string,
  number: number,
  result: ChallengeResult
): Promise<void> {
  await ExpoAlarm.finishChallenge(alarmId, number, JSON.stringify(result));
}
