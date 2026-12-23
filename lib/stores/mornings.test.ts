import { getWakeLog, removeFromWakeLog, type WakeEvent } from 'expo-alarm';

import { db, initializeDatabase, schema } from '../db';
import { perAlarm, timeToGetUp } from '../mornings/details';
import type { ChallengeResult } from '../types';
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

test('what was solved instead, and how many mistakes it took, stays with the challenge', async () => {
  const { id } = useAlarmsStore.getState().createAlarm({
    challenges: [{ type: 'qr', level: 'easy', targetIds: ['gone'] }],
  });
  const result: ChallengeResult = {
    mistakes: 2,
    fallback: { type: 'math', level: 'medium', reason: 'noCodeLeft' },
  };
  native.mockResolvedValueOnce([
    event('1', { alarmId: id }),
    event('2', { alarmId: id, kind: 'solved', number: 0, details: JSON.stringify(result) }),
  ]);
  await store().importLog();

  const [rang, solved] = rows();
  expect(rang).toMatchObject({ challenge: null, mistakes: null, fallback: null });
  expect(JSON.parse(solved.challenge!)).toEqual({ type: 'qr', level: 'easy' });
  expect(solved.mistakes).toBe(2);
  expect(JSON.parse(solved.fallback!)).toEqual(result.fallback);
});

test('a challenge solved as asked has no fallback', async () => {
  native.mockResolvedValueOnce([
    event('1', { kind: 'solved', number: 0, details: JSON.stringify({ mistakes: 0 }) }),
  ]);
  await store().importLog();

  expect(rows()).toMatchObject([{ mistakes: 0, fallback: null }]);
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

test('a deleted alarm leaves its own stats at once, and still counts in the others', async () => {
  const { id } = useAlarmsStore.getState().createAlarm({ label: 'Work' });
  native.mockResolvedValueOnce([
    event('1', { alarmId: id }),
    event('2', { alarmId: id, kind: 'up', at: Date.UTC(2026, 11, 1, 7, 4) }),
  ]);
  await store().importLog();
  const used = () => perAlarm(store().mornings, useAlarmsStore.getState().alarms);
  expect(used()).toMatchObject([{ alarm: { label: 'Work' }, used: 1 }]);

  useAlarmsStore.getState().deleteAlarm(id);
  expect(used()).toEqual([]);
  expect(timeToGetUp(store().mornings)).toBe(4 * 60_000);
});
