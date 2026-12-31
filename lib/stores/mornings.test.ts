import {
  getMotionStatus,
  getWakeLog,
  readMotion,
  removeFromWakeLog,
  setStreak,
  type WakeEvent,
} from 'expo-alarm';

import { db, initializeDatabase, schema } from '../db';
import { perAlarm, timeToGetUp } from '../mornings/details';
import type { ChallengeResult } from '../types';
import { DAY_MS as DAY, MINUTE_MS as MINUTE } from '../utils/time';
import { useAlarmsStore } from './alarms';
import { useMorningsStore } from './mornings';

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
  db.delete(schema.morningMotion).run();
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

test('the widgets are told the streak, and told again when the history is deleted', async () => {
  native.mockResolvedValueOnce([event('1', {}), event('2', { kind: 'up' })]);
  await store().importLog();

  expect(setStreak).toHaveBeenLastCalledWith({
    current: 1,
    longest: 1,
    day: '2026-12-01',
    dayUp: true,
  });

  await store().deleteHistory();
  expect(setStreak).toHaveBeenLastCalledWith({ current: 0, longest: 0, day: null, dayUp: false });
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
  expect(timeToGetUp(store().mornings)).toBe(4 * MINUTE);
});

describe('motion', () => {
  const RANG = Date.UTC(2026, 11, 1, 7);
  const UP = RANG + 4 * MINUTE;
  const saved = () => db.select().from(schema.morningMotion).all();
  const finished = [event('1', {}), event('2', { kind: 'up', at: UP })];

  const importAt = async (now: number, events: WakeEvent[] = []) => {
    jest.useFakeTimers({ now });
    native.mockResolvedValueOnce(events);
    await store().importLog();
  };

  beforeEach(() => {
    jest.mocked(getMotionStatus).mockResolvedValue('authorized');
    jest.mocked(readMotion).mockResolvedValue({
      firstStepsAt: RANG + 2 * MINUTE,
      wentBackAt: null,
    });
  });
  afterEach(() => jest.mocked(getMotionStatus).mockResolvedValue('unavailable'));

  test('is read once 20 minutes have passed, also when nothing new happened', async () => {
    await importAt(UP + 19 * MINUTE, finished);
    expect(readMotion).not.toHaveBeenCalled();

    await importAt(UP + 20 * MINUTE);
    expect(readMotion).toHaveBeenCalledWith(RANG, UP);
    expect(saved()).toEqual([
      {
        morningId: 'm',
        firstStepsAt: RANG + 2 * MINUTE,
        wentBackAt: null,
        checkedAt: UP + 20 * MINUTE,
      },
    ]);
    expect(store().mornings).toMatchObject([{ motion: { outOfBed: 2 * MINUTE, wentBack: false } }]);
  });

  test('is still there after a restart, and not read again, even if it is unknown', async () => {
    jest.mocked(readMotion).mockResolvedValue({ firstStepsAt: null, wentBackAt: null });
    await importAt(UP + DAY, finished);
    await importAt(UP + DAY);

    expect(readMotion).toHaveBeenCalledTimes(1);
    useMorningsStore.setState({ mornings: [] });
    store().loadMornings();
    expect(store().mornings).toMatchObject([{ motion: { outOfBed: null, wentBack: false } }]);
  });

  test('is not read for a morning older than what the phone keeps', async () => {
    await importAt(RANG + 7 * DAY + 1, finished);
    expect(readMotion).not.toHaveBeenCalled();
  });

  test('is not read for a morning on which nobody got up', async () => {
    await importAt(UP + DAY, [event('1', {}), event('2', { kind: 'missed', at: UP })]);
    expect(readMotion).not.toHaveBeenCalled();
  });

  test.each(['notDetermined', 'denied', 'unavailable'] as const)(
    'is not read if it is %s',
    async (status) => {
      jest.mocked(getMotionStatus).mockResolvedValue(status);
      await importAt(UP + DAY, finished);
      expect(readMotion).not.toHaveBeenCalled();
      expect(saved()).toEqual([]);
    }
  );

  test('is tried again after an error, which does not stop the other mornings', async () => {
    jest.spyOn(console, 'error').mockImplementationOnce(() => {});
    jest.mocked(readMotion).mockRejectedValueOnce(new Error('busy'));
    await importAt(UP + DAY, [
      ...finished,
      event('3', { morning: 'n', at: RANG + 60 * MINUTE }),
      event('4', { morning: 'n', kind: 'up', at: UP + 60 * MINUTE }),
    ]);
    expect(saved()).toMatchObject([{ morningId: 'n' }]);

    await importAt(UP + DAY);
    expect(saved()).toHaveLength(2);
  });

  test('is deleted with the history', async () => {
    await importAt(UP + DAY, finished);
    await store().deleteHistory();
    expect(saved()).toEqual([]);
  });

  test('is not saved if the history was deleted meanwhile', async () => {
    jest.mocked(readMotion).mockImplementationOnce(async () => {
      await store().deleteHistory();
      return { firstStepsAt: RANG, wentBackAt: null };
    });
    await importAt(UP + DAY, finished);
    expect(saved()).toEqual([]);
    expect(store().mornings).toEqual([]);
  });
});
