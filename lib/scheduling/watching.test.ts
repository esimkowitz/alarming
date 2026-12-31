import * as ExpoAlarm from 'expo-alarm';
import { AppState } from 'react-native';

import { initializeDatabase } from '../db';
import { useAlarmsStore } from '../stores/alarms';
import { refreshAlarms } from './refresh';
import { catchUp, isWatching, stopWatching } from './watching';

const refresh = () => refreshAlarms(() => {});

/** Switches the alarm off in Control Center, and tells whether it is seen to change in the app */
async function switchedOffOutside(bringIn: () => Promise<void>): Promise<boolean[]> {
  const { id } = useAlarmsStore.getState().createAlarm({ hour: 7, minute: 0 });
  jest.mocked(ExpoAlarm.getOutsideChanges).mockResolvedValueOnce([
    {
      id,
      kind: 'switched',
      revision: 1,
      name: 'Alarm',
      enabled: false,
      hour: 7,
      minute: 0,
      repeatDays: [],
      maxSnoozes: 3,
    },
  ]);

  const seen: boolean[] = [];
  const unsubscribe = useAlarmsStore.subscribe(({ alarms }) => {
    if (alarms.find((alarm) => alarm.id === id)?.enabled === false) seen.push(isWatching());
  });
  await bringIn();
  unsubscribe();
  return seen;
}

/** Jest has a function where the app has a word, so it is assigned over */
const appIs = (state: 'active' | 'background') => Object.assign(AppState, { currentState: state });

beforeAll(() => initializeDatabase());
beforeEach(() => stopWatching());

test('what was switched while the app was closed is not seen to change', async () => {
  appIs('active');
  expect(await switchedOffOutside(() => catchUp(refresh))).not.toContain(true);
});

test('what is switched once the app has caught up is seen to change', async () => {
  appIs('active');
  await catchUp(refresh);
  const seen = await switchedOffOutside(() => useAlarmsStore.getState().importOutside());
  expect(seen).toContain(true);
});

test('nothing is seen to change after the app left the screen', async () => {
  appIs('active');
  await catchUp(refresh);
  stopWatching();
  const seen = await switchedOffOutside(() => useAlarmsStore.getState().importOutside());
  expect(seen).not.toContain(true);
});

test('catching up in the background is not watching', async () => {
  appIs('background');
  await catchUp(refresh);
  expect(isWatching()).toBe(false);
});

test('the app is watched even if catching up fails', async () => {
  appIs('active');
  await expect(catchUp(() => Promise.reject(new Error('No system')))).rejects.toThrow();
  expect(isWatching()).toBe(true);
});
