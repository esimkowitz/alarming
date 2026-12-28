import type { AlarmSession } from 'expo-alarm';

import { answerBy, checksAt } from './activeAlarm';

const session: AlarmSession = {
  alarmId: 'a',
  phase: 'ringing',
  snoozesLeft: 0,
  challengesDone: 0,
  deadline: null,
  soundIsQuiet: false,
  soundInChallenge: false,
  asksForChallenge: false,
};
const deadline = Date.parse('2026-12-22T07:05:00.000Z');

test('a ringing alarm waits for as long as it takes', () => {
  expect(answerBy(session)).toBeNull();
  expect(checksAt(session)).toBeNull();
});

test('a challenge and the wake-up check have to be answered in time', () => {
  expect(answerBy({ ...session, phase: 'challenge', deadline })).toBe(deadline);
  expect(answerBy({ ...session, phase: 'check', deadline })).toBe(deadline);
  expect(checksAt({ ...session, phase: 'check', deadline })).toBeNull();
});

test('while the check is still to come, there is nothing to answer', () => {
  const waiting = { ...session, phase: 'waiting' as const, deadline };
  expect(answerBy(waiting)).toBeNull();
  expect(checksAt(waiting)).toBe(deadline);
});

test('there is no time to keep once the alarm is over', () => {
  expect(answerBy(null)).toBeNull();
  expect(checksAt(null)).toBeNull();
});
