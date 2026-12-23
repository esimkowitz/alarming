import * as ExpoAlarm from 'expo-alarm';
import { router } from 'expo-router';

import { useActiveAlarmStore } from '../stores/activeAlarm';

export async function giveMoreTime(alarmId: string): Promise<void> {
  await ExpoAlarm.extendChallengeDeadline(alarmId);
  useActiveAlarmStore.getState().extendChallengeDeadline();
}

export async function finishChallenge(
  alarmId: string,
  _number: number,
  isLast: boolean
): Promise<void> {
  const store = useActiveAlarmStore.getState();
  if (!isLast) {
    await ExpoAlarm.extendChallengeDeadline(alarmId);
    store.finishChallenge();
    return;
  }

  await ExpoAlarm.dismissAlarm(alarmId);
  ExpoAlarm.clearChallengeState();
  store.completeChallenge();
  if (router.canDismiss()) router.dismissAll();
  router.replace('/');
}
