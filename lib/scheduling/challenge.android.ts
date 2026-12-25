import * as ExpoAlarm from 'expo-alarm';
import { router } from 'expo-router';

import { useActiveAlarmStore } from '../stores/activeAlarm';
import type { ChallengeResult } from '../types';

export async function giveMoreTime(alarmId: string): Promise<void> {
  await ExpoAlarm.extendChallengeDeadline(alarmId);
  useActiveAlarmStore.getState().extendChallengeDeadline();
}

export async function finishChallenge(
  alarmId: string,
  number: number,
  isLast: boolean,
  result: ChallengeResult
): Promise<void> {
  await ExpoAlarm.finishChallenge(alarmId, number, JSON.stringify(result));

  const store = useActiveAlarmStore.getState();
  if (!isLast) {
    store.finishChallenge();
    return;
  }

  store.dismiss();
  if (router.canDismiss()) router.dismissAll();
  router.replace('/');
}
