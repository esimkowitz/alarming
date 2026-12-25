import { dismissEarly, getSnoozes, syncAlarms } from 'expo-alarm';

import { initializeDatabase } from '../db';
import { useAlarmsStore } from './alarms';
import { useSnoozesStore } from './snoozes';

const store = () => useSnoozesStore.getState();
const snooze = { alarmId: 'work', until: 1_000_000 };

beforeAll(() => initializeDatabase());
beforeEach(() => {
  jest.clearAllMocks();
  useSnoozesStore.setState({ snoozes: [] });
});

test('shows what the system says is snoozed', async () => {
  jest.mocked(getSnoozes).mockResolvedValueOnce([snooze]);

  await store().load();

  expect(store().snoozes).toEqual([snooze]);
});

test('dismissing one asks the system, and it is gone at once', async () => {
  useSnoozesStore.setState({ snoozes: [snooze] });

  await store().dismiss('work');

  expect(dismissEarly).toHaveBeenCalledWith('work');
  expect(store().snoozes).toEqual([]);
});

test('a one-time alarm that dismissing ended is switched off', async () => {
  const { id } = useAlarmsStore.getState().createAlarm({});
  jest.mocked(syncAlarms).mockResolvedValueOnce([id]);

  await store().dismiss(id);

  expect(useAlarmsStore.getState().alarms.find((alarm) => alarm.id === id)?.enabled).toBe(false);
});
