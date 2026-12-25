import { addSessionListener, addSwitchListener, getSession, type AlarmSession } from 'expo-alarm';
import { usePathname, useRouter } from 'expo-router';
import { useEffect, useEffectEvent } from 'react';
import { AppState } from 'react-native';

import { useActiveAlarmStore } from '../stores/activeAlarm';
import { useAlarmsStore } from '../stores/alarms';
import { useMorningsStore } from '../stores/mornings';
import { useSettingsStore } from '../stores/settings';
import { useSnoozesStore } from '../stores/snoozes';
import { followTimeZone } from '../utils/timeZone';
import { sendNewAlarmTemplate, syncAlarms } from './alarms';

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

  const show = useEffectEvent((session: AlarmSession | null) => {
    useActiveAlarmStore.getState().follow(session);

    const target = screenFor(session);
    const onAlarmScreen = ['/ringing', '/challenge', '/awake'].some((path) =>
      pathname.startsWith(path)
    );
    if (!target) {
      if (!onAlarmScreen) return;
      // Return to wherever the alarm interrupted, such as an unsaved alarm
      if (router.canGoBack()) router.back();
      else router.replace('/');
    } else if (pathname !== target.pathname) {
      if (onAlarmScreen) router.replace(target.href);
      else router.push(target.href);
    }
  });

  // What Siri or Control Center did while the app was away, or does while it is open
  const importOutside = async () => {
    await useAlarmsStore.getState().importCreated();
    await useAlarmsStore.getState().importChanges();
    await useAlarmsStore.getState().importSwitches();
  };

  const refresh = useEffectEvent(async () => {
    await importOutside();
    const { alarms, switchOff } = useAlarmsStore.getState();
    switchOff(await syncAlarms(alarms));
    show(await getSession());
    await useSnoozesStore.getState().load();
    await useMorningsStore.getState().importLog();
  });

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
      const before = useActiveAlarmStore.getState().activeAlarm?.alarmId;
      show(next);
      // A one-time alarm may just have finished, also if another one goes on
      if (next?.alarmId !== before || !next) refresh().catch(console.error);
      else useMorningsStore.getState().importLog().catch(console.error);
    });
    const switched = addSwitchListener(() => {
      importOutside().catch(console.error);
    });
    const appState = AppState.addEventListener('change', (state) => {
      if (state === 'active') comeBack().catch(console.error);
    });
    return () => {
      settings();
      session.remove();
      switched.remove();
      appState.remove();
    };
  }, [ready]);
}

function screenFor(session: AlarmSession | null) {
  if (!session || session.phase === 'waiting') return null;
  const { alarmId, phase } = session;
  if (phase === 'ringing') {
    return { pathname: `/ringing/${alarmId}`, href: `/ringing/${alarmId}` as const };
  }
  if (phase === 'check') {
    return { pathname: '/awake', href: `/awake?alarmId=${alarmId}` as const };
  }
  return { pathname: '/challenge', href: `/challenge?alarmId=${alarmId}` as const };
}
