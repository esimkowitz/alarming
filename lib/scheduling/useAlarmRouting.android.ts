import { addAlarmFiredListener, addChallengeStartedListener, addWakeLogListener } from 'expo-alarm';
import { usePathname, useRouter } from 'expo-router';
import { useEffect, useEffectEvent } from 'react';
import { AppState } from 'react-native';

import { useAlarmsStore } from '../stores/alarms';
import { useMorningsStore } from '../stores/mornings';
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

    const importLog = () => useMorningsStore.getState().importLog().catch(console.error);
    void syncAlarms(useAlarmsStore.getState().alarms).then(importLog);
    show(resumeAlarm());

    const fired = addAlarmFiredListener(({ id }) => show(alarmFired(id)));
    const challenge = addChallengeStartedListener(({ alarmId }) => show(challengeStarted(alarmId)));
    const wakeLog = addWakeLogListener(importLog);
    const appState = AppState.addEventListener('change', (state) => {
      if (state === 'active') void importLog();
    });
    return () => {
      fired.remove();
      challenge.remove();
      wakeLog.remove();
      appState.remove();
    };
  }, [ready]);
}
