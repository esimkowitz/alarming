import {
  cancelAlarm,
  getAuthorizationStatus,
  getOutsideChanges,
  type OutsideChange,
  outsideChangesSaved,
  scheduleAlarm,
  syncAlarms as syncNative,
} from 'expo-alarm';
import { Alert } from 'react-native';
import { initializeDatabase } from '../db';
import { syncAlarms } from '../scheduling/alarms';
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

describe('what happened outside the app', () => {
  const told = {
    revision: 4,
    hour: 6,
    minute: 45,
    repeatDays: [1, 5],
    name: 'Work',
    maxSnoozes: 3,
    enabled: true,
  };
  const siri = { ...told, id: 'siri', kind: 'created' } as const;
  const outside = (...changes: OutsideChange[]) =>
    jest.mocked(getOutsideChanges).mockResolvedValueOnce(changes);

  beforeEach(() => {
    useSettingsStore.setState({
      settings: { ...DEFAULT_SETTINGS, defaultSnoozeDurationMinutes: 9 },
    });
  });

  test('a new alarm is saved with the settings for new alarms', async () => {
    outside(siri);
    await store().importOutside();

    expect(reloaded('siri')).toMatchObject({
      label: 'Work',
      hour: 6,
      minute: 45,
      repeatDays: [1, 5],
      enabled: true,
      challenges: [],
      snoozeDurationMinutes: 9,
    });
    expect(outsideChangesSaved).toHaveBeenCalledWith({ siri: 4 });
  });

  test('a new alarm that changed while it was saved is saved again, once', async () => {
    outside(siri);
    await store().importOutside();
    store().loadAlarms();
    outside({ ...siri, hour: 8, revision: 5 });
    await store().importOutside();

    expect(store().alarms.filter((alarm) => alarm.id === 'siri')).toMatchObject([{ hour: 8 }]);
  });

  test('a new alarm keeps snooze off if Siri was asked for none', async () => {
    outside({ ...siri, maxSnoozes: 0 });
    await store().importOutside();

    expect(reloaded('siri')).toMatchObject({ maxSnoozes: 0 });
  });

  test('a new alarm can have no name and be off', async () => {
    outside({ ...siri, name: 'Alarm', enabled: false });
    await store().importOutside();

    expect(reloaded('siri')).toMatchObject({ label: '', enabled: false });
  });

  // The system calls one without a name Alarm
  test.each([
    ['one without a name still has none', '', 'Alarm', ''],
    ['one that is called Alarm keeps its name', 'Alarm', 'Alarm', 'Alarm'],
    ['one can be renamed to Alarm', 'Gym', 'Alarm', 'Alarm'],
    ['one can get a name', '', 'Work', 'Work'],
  ])('after an edit, %s', async (_, label, name, expected) => {
    const { id } = store().createAlarm({ label });
    outside({ ...told, id, kind: 'edited', name });
    await store().importOutside();

    expect(reloaded(id)?.label).toBe(expected);
  });

  test('an edit is saved, and leaves the rest', async () => {
    const { id } = store().createAlarm({ label: 'Gym', volume: 0.5 });
    outside({ ...told, id, kind: 'edited', maxSnoozes: 0, enabled: false });
    await store().importOutside();

    expect(reloaded(id)).toMatchObject({
      label: 'Work',
      hour: 6,
      minute: 45,
      repeatDays: [1, 5],
      maxSnoozes: 0,
      enabled: false,
      volume: 0.5,
    });
    expect(outsideChangesSaved).toHaveBeenCalledWith({ [id]: 4 });
  });

  test('an edit does not bring back an alarm that was deleted in the app', async () => {
    outside({ ...told, id: 'gone', kind: 'edited' });
    await store().importOutside();

    expect(reloaded('gone')).toBeUndefined();
  });

  test('a switch only changes the switch', async () => {
    const { id } = store().createAlarm({ label: 'Gym', hour: 9 });
    outside({ ...told, id, kind: 'switched', enabled: false });
    await store().importOutside();

    expect(reloaded(id)).toMatchObject({ enabled: false, label: 'Gym', hour: 9 });
    expect(store().alarms.find((alarm) => alarm.id === id)?.enabled).toBe(false);
  });

  test('a deleted alarm goes', async () => {
    const { id } = store().createAlarm({});
    outside({ id, kind: 'deleted', revision: 7 });
    await store().importOutside();

    expect(reloaded(id)).toBeUndefined();
    expect(outsideChangesSaved).toHaveBeenCalledWith({ [id]: 7 });
  });

  test('the system is not told again, which would forget a snooze', async () => {
    const [one, two] = [store().createAlarm({}), store().createAlarm({})];
    jest.clearAllMocks();
    outside(
      siri,
      { ...told, id: one.id, kind: 'edited' },
      { id: two.id, kind: 'deleted', revision: 5 }
    );
    await store().importOutside();

    expect(scheduleAlarm).not.toHaveBeenCalled();
    expect(cancelAlarm).not.toHaveBeenCalled();
  });

  // The system keeps a switch against the app's alarms only until the app says it has it
  test('a switch is not undone by a sync that began before it', async () => {
    const { id } = store().createAlarm({ enabled: false });
    jest.clearAllMocks();
    let allow = (_: 'authorized') => {};
    jest
      .mocked(getAuthorizationStatus)
      .mockReturnValueOnce(new Promise((resolve) => (allow = resolve)));

    const synced = syncAlarms(store().alarms);
    outside({ ...told, id, kind: 'switched', enabled: true });
    const imported = store().importOutside();
    await new Promise(process.nextTick);

    expect(reloaded(id)?.enabled).toBe(true);
    expect(outsideChangesSaved).not.toHaveBeenCalled();

    allow('authorized');
    await Promise.all([synced, imported]);

    const [sent] = jest.mocked(syncNative).mock.invocationCallOrder;
    const [confirmed] = jest.mocked(outsideChangesSaved).mock.invocationCallOrder;
    expect(sent).toBeLessThan(confirmed);
  });
});
