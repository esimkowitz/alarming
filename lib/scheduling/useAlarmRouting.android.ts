import { addAlarmFiredListener, addChallengeStartedListener } from 'expo-alarm';
import { usePathname, useRouter } from 'expo-router';
import { useEffect, useEffectEvent } from 'react';

import { useAlarmsStore } from '../stores/alarms';
import { syncAlarms } from './alarms';
import { alarmFired, challengeStarted, resumeAlarm, type AlarmScreen } from './androidSession';

/** On Android, JavaScript still keeps track of what an alarm is doing. */
export function useAlarmRouting(ready: boolean): void {
  const router = useRouter();
  const pathname = usePathname();

  const show = useEffectEvent((target: AlarmScreen | null) => {
    if (!target) return;

    const { screen, alarmId } = target;
    const href =
      screen === 'ringing'
        ? (`/ringing/${alarmId}` as const)
        : (`/challenge?alarmId=${alarmId}` as const);
    // In place of the alarm's last screen, so that the end leads back to what it interrupted
    if (pathname.startsWith('/ringing') || pathname.startsWith('/challenge')) router.replace(href);
    else router.push(href);
  });

  useEffect(() => {
    if (!ready) return;

    void syncAlarms(useAlarmsStore.getState().alarms);
    show(resumeAlarm());

    const fired = addAlarmFiredListener(({ id }) => show(alarmFired(id)));
    const challenge = addChallengeStartedListener(({ alarmId }) => show(challengeStarted(alarmId)));
    return () => {
      fired.remove();
      challenge.remove();
    };
  }, [ready]);
}
