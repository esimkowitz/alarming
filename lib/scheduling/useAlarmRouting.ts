import { addOutsideListener, addSessionListener, type AlarmSession } from 'expo-alarm';
import { usePathname, useRouter } from 'expo-router';
import { useEffect, useEffectEvent, useRef } from 'react';
import { AppState } from 'react-native';

import { useActiveAlarmStore } from '../stores/activeAlarm';
import { useAlarmsStore } from '../stores/alarms';
import { useMorningsStore } from '../stores/mornings';
import { useSettingsStore } from '../stores/settings';
import { followTimeZone } from '../utils/timeZone';
import { sendNewAlarmTemplate } from './alarms';
import { moveFor } from './alarmScreen';
import { refreshAlarms } from './refresh';

/**
 * Keeps the system's alarms in line with the saved ones, and shows the screen that an alarm needs.
 * Call once, in the root layout.
 *
 * The native engine decides what an alarm is doing. This only follows it: the app may have been
 * started by a button on the lock screen, long after the engine dealt with it.
 */
export function useAlarmRouting(ready: boolean): void {
  const router = useRouter();
  const pathname = usePathname();

  // Where the app was told to go, until it is there. `pathname` only changes once the screen has opened.
  const goingTo = useRef<string | null>(null);
  useEffect(() => {
    goingTo.current = null;
  }, [pathname]);

  const show = useEffectEvent((session: AlarmSession | null) => {
    useActiveAlarmStore.setState({ session });

    const move = moveFor(session, goingTo.current ?? pathname);
    if (!move) return;
    if (move.how === 'leave') {
      goingTo.current = '/';
      // Return to wherever the alarm interrupted, such as an unsaved alarm
      if (router.canGoBack()) router.back();
      else router.replace('/');
    } else {
      goingTo.current = move.pathname;
      router[move.how](move.href);
    }
  });

  const refresh = useEffectEvent(() => refreshAlarms(show));

  const comeBack = useEffectEvent(async () => {
    await followTimeZone(pathname);
    await refresh();
  });

  useEffect(() => {
    if (!ready) return;

    refresh().catch(console.error);
    const template = () =>
      sendNewAlarmTemplate(useSettingsStore.getState().settings).catch(console.error);
    void template();
    const settings = useSettingsStore.subscribe(() => void template());
    const session = addSessionListener((next) => {
      const before = useActiveAlarmStore.getState().session?.alarmId;
      show(next);
      // A one-time alarm may just have finished, also if another one goes on
      if (next?.alarmId !== before || !next) refresh().catch(console.error);
      else useMorningsStore.getState().importLog().catch(console.error);
    });
    const outside = addOutsideListener(() => {
      useAlarmsStore.getState().importOutside().catch(console.error);
    });
    const appState = AppState.addEventListener('change', (state) => {
      if (state === 'active') comeBack().catch(console.error);
      // In case it never got there
      if (state === 'background') goingTo.current = null;
    });
    return () => {
      settings();
      session.remove();
      outside.remove();
      appState.remove();
    };
  }, [ready]);
}
