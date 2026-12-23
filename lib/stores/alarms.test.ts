import { scheduleAlarm } from 'expo-alarm';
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
  jest.clearAllMocks();
  store().loadAlarms();
  store().alarms.forEach(({ id }) => store().deleteAlarm(id));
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

test('the native alarm is told which challenge comes first', () => {
  store().createAlarm({
    challenges: [
      { type: 'memory', level: 'easy', targetIds: [] },
      { type: 'math', level: 'easy', targetIds: [] },
    ],
  });

  expect(scheduleAlarm).toHaveBeenCalledWith(expect.objectContaining({ challengeType: 'memory' }));
});

test('the native alarm is told when there is no challenge', () => {
  store().createAlarm({});

  expect(scheduleAlarm).toHaveBeenCalledWith(expect.objectContaining({ challengeType: 'none' }));
});

test('a disabled alarm is not scheduled', () => {
  store().createAlarm({ enabled: false });

  expect(scheduleAlarm).not.toHaveBeenCalled();
});
