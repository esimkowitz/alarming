import * as ExpoAlarm from 'expo-alarm';

import type { ChallengeResult } from '../types';

// The native engine keeps count, and useAlarmRouting follows it

export async function giveMoreTime(alarmId: string): Promise<void> {
  await ExpoAlarm.extendChallengeDeadline(alarmId);
}

export async function finishChallenge(
  alarmId: string,
  number: number,
  _isLast: boolean,
  result: ChallengeResult
): Promise<void> {
  await ExpoAlarm.finishChallenge(alarmId, number, JSON.stringify(result));
}
