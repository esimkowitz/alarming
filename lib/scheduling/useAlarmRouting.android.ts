import {
  addAlarmFiredListener,
  addChallengeStartedListener,
  clearChallengeState,
  getPendingChallengeAlarmId,
  requestAuthorization,
  scheduleChallengeSnooze,
  type AlarmFiredEvent,
} from 'expo-alarm';
import { useRouter } from 'expo-router';
import { useEffect, useEffectEvent } from 'react';

import { useActiveAlarmStore } from '../stores/activeAlarm';
import { useAlarmsStore } from '../stores/alarms';
import { syncAlarms } from './alarms';

/** On Android, JavaScript still keeps track of what an alarm is doing. */
export function useAlarmRouting(ready: boolean): void {
  const router = useRouter();
  const findAlarm = (id: string) =>
    useAlarmsStore.getState().alarms.find((alarm) => alarm.id === id);

  const handleFired = useEffectEvent(({ id }: AlarmFiredEvent) => {
    if (!findAlarm(id)) return;

    const { activeAlarm, challengeTimeout, startAlarm } = useActiveAlarmStore.getState();
    if (activeAlarm?.alarmId === id && activeAlarm.inChallengeMode) {
      const deadline = activeAlarm.challengeDeadline
        ? new Date(activeAlarm.challengeDeadline).getTime()
        : 0;
      // Still working on the challenge
      if (deadline > Date.now()) return;
      challengeTimeout();
    }
    // The challenge screen is about to open instead
    if (getPendingChallengeAlarmId() === id) return;

    startAlarm(id);
    router.push(`/ringing/${id}`);
  });

  const handleChallengeStarted = useEffectEvent((alarmId: string) => {
    const alarm = findAlarm(alarmId);
    const challenge = alarm?.challenges.at(0);
    if (!alarm || !challenge) return;

    useActiveAlarmStore.getState().startChallengeMode();
    scheduleChallengeSnooze(alarmId, alarm.soundId).catch(console.error);
    router.push(`/challenge/${challenge.type}?alarmId=${alarmId}`);
  });

  const openPendingChallenge = useEffectEvent(() => {
    const alarmId = getPendingChallengeAlarmId();
    const challenge = alarmId ? findAlarm(alarmId)?.challenges.at(0) : undefined;
    if (!alarmId || !challenge) return;

    useActiveAlarmStore.getState().startAlarm(alarmId);
    useActiveAlarmStore.getState().startChallengeMode();
    router.replace(`/challenge/${challenge.type}?alarmId=${alarmId}`);
    clearChallengeState();
  });

  useEffect(() => {
    const fired = addAlarmFiredListener((event) => handleFired(event));
    const challenge = addChallengeStartedListener(({ alarmId }) => handleChallengeStarted(alarmId));
    return () => {
      fired.remove();
      challenge.remove();
    };
  }, []);

  useEffect(() => {
    if (!ready) return;
    requestAuthorization()
      .then((status) =>
        status === 'authorized' ? syncAlarms(useAlarmsStore.getState().alarms) : undefined
      )
      .catch(console.error);
    openPendingChallenge();
  }, [ready]);
}
