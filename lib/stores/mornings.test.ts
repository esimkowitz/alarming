import { getWakeLog, removeFromWakeLog, type WakeEvent } from 'expo-alarm';

import { db, initializeDatabase, schema } from '../db';
import { useAlarmsStore } from './alarms';
import { useMorningsStore } from './mornings';

const DAY = 86_400_000;
const native = jest.mocked(getWakeLog);
const store = () => useMorningsStore.getState();
const rows = () => db.select().from(schema.wakeLog).all();

const event = (id: string, changes: Partial<WakeEvent>): WakeEvent => ({
  id,
  morning: 'm',
  alarmId: 'a',
  label: 'Work',
  kind: 'rang',
  at: Date.UTC(2026, 11, 1, 7),
  utcOffsetMinutes: 0,
  number: null,
  ...changes,
});

beforeAll(() => initializeDatabase());
beforeEach(() => {
  db.delete(schema.wakeLog).run();
  useAlarmsStore.getState().loadAlarms();
  useAlarmsStore.getState().alarms.forEach(({ id }) => useAlarmsStore.getState().deleteAlarm(id));
  jest.clearAllMocks();
});
afterEach(() => jest.useRealTimers());

test('copies what happened, then removes it from the native log', async () => {
  native.mockResolvedValueOnce([
    event('1', {}),
    event('2', { kind: 'up', at: Date.UTC(2026, 11, 1, 7, 4) }),
  ]);
  await store().importLog();

  expect(rows()).toHaveLength(2);
  expect(removeFromWakeLog).toHaveBeenCalledWith(['1', '2']);
  expect(store().mornings).toMatchObject([{ outcome: 'up' }]);
});

test('an event that comes twice is kept once', async () => {
  native.mockResolvedValue([event('1', {})]);
  await store().importLog();
  await store().importLog();
  native.mockResolvedValue([]);

  expect(rows()).toHaveLength(1);
});

test('a solved challenge keeps its type and level, even if the alarm changes later', async () => {
  const { id } = useAlarmsStore.getState().createAlarm({
    challenges: [
      { type: 'math', level: 'easy', targetIds: [] },
      { type: 'memory', level: 'hard', targetIds: [] },
    ],
  });
  native.mockResolvedValueOnce([event('1', { alarmId: id, kind: 'solved', number: 1 })]);
  await store().importLog();

  expect(JSON.parse(rows()[0].challenge!)).toEqual({ type: 'memory', level: 'hard' });
});

test('30 days after deleting an alarm its name is erased, and the morning stays', async () => {
  const { id } = useAlarmsStore.getState().createAlarm({ label: 'Work' });
  native.mockResolvedValueOnce([
    event('1', { alarmId: id }),
    event('2', { alarmId: id, kind: 'up' }),
  ]);
  await store().importLog();
  useAlarmsStore.getState().deleteAlarm(id);

  jest.useFakeTimers({ now: Date.now() + 29 * DAY });
  store().loadMornings();
  expect(rows()[0].alarmLabel).toBe('Work');

  jest.setSystemTime(Date.now() + 2 * DAY);
  store().loadMornings();
  expect(rows()).toMatchObject([
    { alarmId: null, alarmLabel: null },
    { alarmId: null, alarmLabel: null },
  ]);
  expect(store().mornings).toMatchObject([{ outcome: 'up' }]);
});

test('what an alarm did just before it was deleted is forgotten too', async () => {
  native.mockResolvedValueOnce([event('1', { alarmId: 'gone', kind: 'switchedOff' })]);
  await store().importLog();
  expect(rows()[0].forgetAt).not.toBeNull();
});

test('deleting the history also drops what was not copied yet', async () => {
  native.mockResolvedValueOnce([event('1', {})]);
  await store().importLog();
  native.mockResolvedValueOnce([event('2', {})]);
  await store().deleteHistory();

  expect(rows()).toEqual([]);
  expect(removeFromWakeLog).toHaveBeenLastCalledWith(['2']);
  expect(store().mornings).toEqual([]);
});
