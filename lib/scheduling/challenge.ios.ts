import * as ExpoAlarm from 'expo-alarm';

// The native engine keeps count, and useAlarmRouting follows it

export async function giveMoreTime(alarmId: string): Promise<void> {
  await ExpoAlarm.extendChallengeDeadline(alarmId);
}

export async function finishChallenge(alarmId: string, number: number): Promise<void> {
  await ExpoAlarm.finishChallenge(alarmId, number);
}
