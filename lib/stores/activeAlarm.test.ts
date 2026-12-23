import { useActiveAlarmStore } from './activeAlarm';

const store = () => useActiveAlarmStore.getState();
const NOW = new Date('2026-12-22T07:00:00.000Z');

beforeEach(() => {
  jest.useFakeTimers({ now: NOW });
  useActiveAlarmStore.setState({ activeAlarm: null });
});
afterEach(() => jest.useRealTimers());

test('starting an alarm begins with no snoozes and no challenge', () => {
  store().startAlarm('a');

  expect(store().activeAlarm).toMatchObject({
    alarmId: 'a',
    snoozeCount: 0,
    inChallengeMode: false,
    challengeDeadline: null,
  });
});

test('snoozing counts each snooze', () => {
  store().startAlarm('a');
  store().snooze();
  store().snooze();

  expect(store().activeAlarm?.snoozeCount).toBe(2);
});

test('starting the challenge sets a deadline 60 seconds away', () => {
  store().startAlarm('a');
  store().startChallengeMode();

  expect(store().activeAlarm).toMatchObject({
    inChallengeMode: true,
    challengeDeadline: '2026-12-22T07:01:00.000Z',
  });
});

test('extending the challenge pushes the deadline out from now', () => {
  store().startAlarm('a');
  store().startChallengeMode();
  jest.advanceTimersByTime(30_000);
  store().extendChallengeDeadline();

  expect(store().activeAlarm?.challengeDeadline).toBe('2026-12-22T07:01:30.000Z');
});

test('ringing again after a timeout stays in challenge mode and counts the attempt', () => {
  store().startAlarm('a');
  store().startChallengeMode();
  store().challengeTimeout();
  store().startAlarm('a');

  expect(store().activeAlarm).toMatchObject({
    inChallengeMode: true,
    challengeDeadline: null,
    challengeAttempts: 1,
  });
});

test('a different alarm starts fresh even during a challenge', () => {
  store().startAlarm('a');
  store().startChallengeMode();
  store().startAlarm('b');

  expect(store().activeAlarm).toMatchObject({ alarmId: 'b', inChallengeMode: false });
});

test('completing the challenge clears the active alarm', () => {
  store().startAlarm('a');
  store().startChallengeMode();
  store().completeChallenge();

  expect(store().activeAlarm).toBeNull();
});

const session = { alarmId: 'a', snoozesLeft: 0, challengesDone: 0, soundIsQuiet: false };

test('waiting for the wake-up check is not a challenge, and says when it rings', () => {
  store().follow({ ...session, phase: 'waiting', deadline: NOW.getTime() + 300_000 });

  expect(store().activeAlarm).toMatchObject({
    wakeCheckAt: '2026-12-22T07:05:00.000Z',
    inChallengeMode: false,
    challengeDeadline: null,
  });
});

test('there is no upcoming check once the question is being asked', () => {
  store().follow({ ...session, phase: 'check', deadline: NOW.getTime() + 60_000 });

  expect(store().activeAlarm).toMatchObject({
    wakeCheckAt: null,
    challengeDeadline: '2026-12-22T07:01:00.000Z',
  });
});

test('finished challenges stay finished when the alarm rings again', () => {
  store().startAlarm('a');
  store().startChallengeMode();
  jest.advanceTimersByTime(30_000);
  store().finishChallenge();
  expect(store().activeAlarm).toMatchObject({
    challengesDone: 1,
    challengeDeadline: '2026-12-22T07:01:30.000Z',
  });

  store().challengeTimeout();
  store().startAlarm('a');
  store().startChallengeMode();
  expect(store().activeAlarm?.challengesDone).toBe(1);
});
