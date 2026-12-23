import { getPendingChallengeAlarmId, getRingingAlarmId, scheduleChallengeSnooze } from 'expo-alarm';

import { useActiveAlarmStore } from '../stores/activeAlarm';
import { useAlarmsStore } from '../stores/alarms';

/** The screen that an alarm needs now */
export interface AlarmScreen {
  screen: 'ringing' | 'challenge';
  alarmId: string;
}

const findAlarm = (id: string | null) =>
  useAlarmsStore.getState().alarms.find((alarm) => alarm.id === id);

/** An alarm rings: at its time, after a snooze, or because its challenge took too long. */
export function alarmFired(alarmId: string): AlarmScreen | null {
  if (!findAlarm(alarmId)) return null;

  const { activeAlarm, challengeTimeout, startAlarm } = useActiveAlarmStore.getState();
  if (activeAlarm?.alarmId === alarmId && activeAlarm.inChallengeMode) challengeTimeout();
  startAlarm(alarmId);
  return { screen: 'ringing', alarmId };
}

/** Stop was pressed on an alarm with challenges, so it rings again unless they are done in time. */
export function challengeStarted(alarmId: string): AlarmScreen | null {
  const alarm = findAlarm(alarmId);
  if (!alarm?.challenges.length) return null;

  useActiveAlarmStore.getState().startChallengeMode();
  scheduleChallengeSnooze(alarmId, alarm.soundId).catch(console.error);
  return { screen: 'challenge', alarmId };
}

/**
 * Where to go on when the app starts. An alarm may have rung before anything here could listen for
 * it, and Android also starts the screens again when the display changes, such as in a fold.
 */
export function resumeAlarm(): AlarmScreen | null {
  const pending = getPendingChallengeAlarmId();
  let challenge: AlarmScreen | null = null;
  if (pending && findAlarm(pending)) {
    useActiveAlarmStore.getState().startAlarm(pending);
    challenge = challengeStarted(pending);
  }

  const ringing = getRingingAlarmId();
  return (ringing && alarmFired(ringing)) || challenge;
}
