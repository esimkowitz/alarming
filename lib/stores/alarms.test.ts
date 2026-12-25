import {
  cancelAlarm,
  createdAlarmsSaved,
  getCreatedAlarms,
  getOutsideChanges,
  getSwitches,
  outsideChangesSaved,
  scheduleAlarm,
  switchesSaved,
} from 'expo-alarm';
import { Alert } from 'react-native';
import { initializeDatabase } from '../db';
import { DEFAULT_SETTINGS } from '../types';
import { useAlarmsStore } from './alarms';
import { useSettingsStore } from './settings';

const store = () => useAlarmsStore.getState();

/** Read back what a relaunched app would see. */
function reloaded(id: string) {
  store().loadAlarms();
  return store().alarms.find((alarm) => alarm.id === id);
}

beforeAll(() => initializeDatabase());
beforeEach(() => {
  store().loadAlarms();
  store().alarms.forEach(({ id }) => store().deleteAlarm(id));
  jest.clearAllMocks();
});

test('a new alarm has no challenges', () => {
  const { id } = store().createAlarm({});

  expect(reloaded(id)?.challenges).toEqual([]);
});

test('challenges are saved in order', () => {
  const challenges = [
    { type: 'math' as const, level: 'hard' as const, targetIds: [] },
    { type: 'qr' as const, level: 'easy' as const, targetIds: ['kitchen'] },
  ];

  const { id } = store().createAlarm({ challenges });

  expect(reloaded(id)?.challenges).toEqual(challenges);
});

test('editing an alarm saves the change and keeps the rest', () => {
  const { id } = store().createAlarm({ label: 'Work', repeatDays: [1, 2] });

  store().updateAlarm(id, {
    challenges: [{ type: 'memory', level: 'medium', targetIds: [] }],
  });

  expect(reloaded(id)).toMatchObject({
    label: 'Work',
    repeatDays: [1, 2],
    challenges: [{ type: 'memory', level: 'medium', targetIds: [] }],
  });
});

test('a deleted alarm stays deleted', () => {
  const { id } = store().createAlarm({});
  store().deleteAlarm(id);

  expect(reloaded(id)).toBeUndefined();
});

test('the native alarm is told how many challenges there are', () => {
  store().createAlarm({
    challenges: [
      { type: 'memory', level: 'easy', targetIds: [] },
      { type: 'math', level: 'easy', targetIds: [] },
    ],
  });

  expect(scheduleAlarm).toHaveBeenCalledWith(expect.objectContaining({ challengeCount: 2 }));
});

test('the native alarm is told when there is no challenge', () => {
  store().createAlarm({});

  expect(scheduleAlarm).toHaveBeenCalledWith(expect.objectContaining({ challengeCount: 0 }));
});

test('the native side is told of an alarm that is off', () => {
  store().createAlarm({ enabled: false });

  expect(scheduleAlarm).toHaveBeenCalledWith(expect.objectContaining({ enabled: false }));
});

test('the native alarm is told the snooze limit and duration', () => {
  store().createAlarm({ maxSnoozes: 2, snoozeDurationMinutes: 5 });

  expect(scheduleAlarm).toHaveBeenCalledWith(
    expect.objectContaining({ maxSnoozes: 2, snoozeDurationMinutes: 5 })
  );
});

test('switching an alarm off keeps it known to the native side', () => {
  const { id } = store().createAlarm({});
  store().toggleAlarm(id);

  expect(scheduleAlarm).toHaveBeenLastCalledWith(expect.objectContaining({ id, enabled: false }));
  expect(cancelAlarm).not.toHaveBeenCalled();
});

test('a switch made outside the app is saved, and then reported as saved', async () => {
  const { id } = store().createAlarm({});
  jest.clearAllMocks();
  jest.mocked(getSwitches).mockResolvedValueOnce({ [id]: false });

  await store().importSwitches();

  expect(reloaded(id)?.enabled).toBe(false);
  expect(store().alarms.find((alarm) => alarm.id === id)?.enabled).toBe(false);
  expect(switchesSaved).toHaveBeenCalledWith({ [id]: false });
  // The native side made the change, so it is not told again
  expect(scheduleAlarm).not.toHaveBeenCalled();
});

test('editing an alarm sets it again without cancelling it first', () => {
  const { id } = store().createAlarm({});
  store().updateAlarm(id, { hour: 9 });

  expect(scheduleAlarm).toHaveBeenLastCalledWith(
    expect.objectContaining({ schedule: expect.objectContaining({ hour: 9 }) })
  );
  expect(cancelAlarm).not.toHaveBeenCalled();
});

test('finished one-time alarms are saved as off, leaving the native side alone', () => {
  const done = store().createAlarm({ label: 'Done' });
  const other = store().createAlarm({ label: 'Other' });
  jest.clearAllMocks();

  store().switchOff([done.id]);

  expect(reloaded(done.id)?.enabled).toBe(false);
  expect(reloaded(other.id)?.enabled).toBe(true);
  expect(scheduleAlarm).not.toHaveBeenCalled();
  expect(cancelAlarm).not.toHaveBeenCalled();
});

test('an alarm that could not be set is switched off, and the user is told', async () => {
  const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  jest.spyOn(console, 'error').mockImplementation(() => {});
  jest.mocked(scheduleAlarm).mockRejectedValueOnce(new Error('denied'));

  const { id } = store().createAlarm({});
  await new Promise(process.nextTick);

  expect(reloaded(id)?.enabled).toBe(false);
  expect(alert).toHaveBeenCalledWith('Alarm not set', expect.any(String), expect.any(Array));
});

test('the native alarm is told the volume, fade-in and challenge sound', () => {
  store().createAlarm({ volume: 0.4, fadeInSeconds: 30, muteWhileSolving: true });

  expect(scheduleAlarm).toHaveBeenCalledWith(
    expect.objectContaining({ volume: 0.4, fadeInSeconds: 30, soundInChallenge: false })
  );
});

test('a new alarm does not fade in, and keeps sounding during its challenge', () => {
  const { id } = store().createAlarm({});

  expect(reloaded(id)).toMatchObject({ fadeInSeconds: 0, muteWhileSolving: false });
  expect(scheduleAlarm).toHaveBeenCalledWith(
    expect.objectContaining({ fadeInSeconds: 0, soundInChallenge: true })
  );
});

test('the fade-in is saved', () => {
  const { id } = store().createAlarm({ fadeInSeconds: 60 });

  expect(reloaded(id)?.fadeInSeconds).toBe(60);
});

test('the wake-up check is off for new alarms, and saved when chosen', () => {
  const plain = store().createAlarm({});
  const checked = store().createAlarm({ wakeCheckMinutes: 10 });

  expect(reloaded(plain.id)?.wakeCheckMinutes).toBe(0);
  expect(reloaded(checked.id)?.wakeCheckMinutes).toBe(10);
  expect(scheduleAlarm).toHaveBeenLastCalledWith(expect.objectContaining({ wakeCheckMinutes: 10 }));
});

describe('alarms made with Siri or Shortcuts', () => {
  const made = {
    id: 'siri',
    hour: 6,
    minute: 45,
    repeatDays: [1, 5],
    name: 'Work',
    maxSnoozes: 3,
    enabled: true,
  };

  beforeEach(() => {
    useSettingsStore.setState({
      settings: { ...DEFAULT_SETTINGS, defaultSnoozeDurationMinutes: 9 },
    });
    jest.mocked(getCreatedAlarms).mockResolvedValue([made]);
  });

  test('are saved with the settings for new alarms', async () => {
    await store().importCreated();

    expect(reloaded('siri')).toMatchObject({
      label: 'Work',
      hour: 6,
      minute: 45,
      repeatDays: [1, 5],
      enabled: true,
      challenges: [],
      snoozeDurationMinutes: 9,
    });
    expect(createdAlarmsSaved).toHaveBeenCalledWith(['siri']);
  });

  test('are not set again, which would forget a snooze', async () => {
    await store().importCreated();

    expect(scheduleAlarm).not.toHaveBeenCalled();
  });

  test('are saved only once', async () => {
    await store().importCreated();
    await store().importCreated();

    expect(store().alarms.filter((alarm) => alarm.id === 'siri')).toHaveLength(1);
  });

  test('keep snooze off if Siri was asked for none', async () => {
    jest.mocked(getCreatedAlarms).mockResolvedValue([{ ...made, maxSnoozes: 0 }]);

    await store().importCreated();

    expect(reloaded('siri')).toMatchObject({ maxSnoozes: 0 });
  });

  test('can have no name and be off', async () => {
    jest.mocked(getCreatedAlarms).mockResolvedValue([{ ...made, name: null, enabled: false }]);

    await store().importCreated();

    expect(reloaded('siri')).toMatchObject({ label: 'Alarm', enabled: false });
  });
});

describe('what Siri changed or deleted', () => {
  const change = {
    hour: 8,
    minute: 15,
    repeatDays: [2],
    name: null,
    maxSnoozes: 0,
    enabled: false,
    revision: 4,
  };

  test('an edit is saved without setting the alarm again', async () => {
    const { id } = store().createAlarm({ label: 'Work', volume: 0.5 });
    jest.clearAllMocks();
    jest.mocked(getOutsideChanges).mockResolvedValueOnce({
      edited: [{ ...change, id }],
      deleted: [],
    });

    await store().importChanges();

    expect(reloaded(id)).toMatchObject({
      label: 'Alarm',
      hour: 8,
      minute: 15,
      repeatDays: [2],
      maxSnoozes: 0,
      enabled: false,
      volume: 0.5,
    });
    expect(scheduleAlarm).not.toHaveBeenCalled();
    expect(outsideChangesSaved).toHaveBeenCalledWith({ [id]: 4 }, []);
  });

  test('a deleted alarm goes, and is not cancelled again', async () => {
    const { id } = store().createAlarm({});
    jest.clearAllMocks();
    jest.mocked(getOutsideChanges).mockResolvedValueOnce({ edited: [], deleted: [id] });

    await store().importChanges();

    expect(reloaded(id)).toBeUndefined();
    expect(cancelAlarm).not.toHaveBeenCalled();
    expect(outsideChangesSaved).toHaveBeenCalledWith({}, [id]);
  });
});
