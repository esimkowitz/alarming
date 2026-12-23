import { cancelAlarm, scheduleAlarm } from 'expo-alarm';
import { Alert } from 'react-native';
import { initializeDatabase } from '../db';
import { useAlarmsStore } from './alarms';

jest.mock('expo-crypto', () => ({
  randomUUID: () => process.getBuiltinModule('node:crypto').randomUUID(),
}));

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

test('the native alarm is told which challenge comes first, and how many there are', () => {
  store().createAlarm({
    challenges: [
      { type: 'memory', level: 'easy', targetIds: [] },
      { type: 'math', level: 'easy', targetIds: [] },
    ],
  });

  expect(scheduleAlarm).toHaveBeenCalledWith(
    expect.objectContaining({ challengeType: 'memory', challengeCount: 2 })
  );
});

test('the native alarm is told when there is no challenge', () => {
  store().createAlarm({});

  expect(scheduleAlarm).toHaveBeenCalledWith(
    expect.objectContaining({ challengeType: 'none', challengeCount: 0 })
  );
});

test('a disabled alarm is not scheduled', () => {
  store().createAlarm({ enabled: false });

  expect(scheduleAlarm).not.toHaveBeenCalled();
});

test('the native alarm is told the snooze limit and duration', () => {
  store().createAlarm({ maxSnoozes: 2, snoozeDurationMinutes: 5 });

  expect(scheduleAlarm).toHaveBeenCalledWith(
    expect.objectContaining({ maxSnoozes: 2, snoozeDurationMinutes: 5 })
  );
});

test('switching an alarm off cancels it', () => {
  const { id } = store().createAlarm({});
  store().toggleAlarm(id);

  expect(cancelAlarm).toHaveBeenCalledWith(id);
  expect(scheduleAlarm).toHaveBeenCalledTimes(1);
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
