import type { AlarmSession } from 'expo-alarm';

import { useActiveAlarmStore } from './activeAlarm';

const NOW = Date.parse('2026-12-22T07:00:00.000Z');
const session: Omit<AlarmSession, 'phase'> = {
  alarmId: 'a',
  snoozesLeft: 0,
  challengesDone: 0,
  deadline: null,
  soundIsQuiet: false,
};

const follow = (next: AlarmSession | null) => {
  useActiveAlarmStore.getState().follow(next);
  return useActiveAlarmStore.getState().activeAlarm;
};

test('a ringing alarm has no deadline, and says how often it can be snoozed', () => {
  expect(follow({ ...session, phase: 'ringing', snoozesLeft: 2 })).toMatchObject({
    alarmId: 'a',
    snoozesLeft: 2,
    inChallengeMode: false,
    challengeDeadline: null,
  });
});

test('a challenge has a deadline, and a count of the finished ones', () => {
  expect(
    follow({ ...session, phase: 'challenge', challengesDone: 1, deadline: NOW + 60_000 })
  ).toMatchObject({
    inChallengeMode: true,
    challengesDone: 1,
    challengeDeadline: '2026-12-22T07:01:00.000Z',
  });
});

test('waiting for the wake-up check is not a challenge, and says when it rings', () => {
  expect(follow({ ...session, phase: 'waiting', deadline: NOW + 300_000 })).toMatchObject({
    wakeCheckAt: '2026-12-22T07:05:00.000Z',
    inChallengeMode: false,
    challengeDeadline: null,
  });
});

test('there is no upcoming check once the question is being asked', () => {
  expect(follow({ ...session, phase: 'check', deadline: NOW + 60_000 })).toMatchObject({
    wakeCheckAt: null,
    challengeDeadline: '2026-12-22T07:01:00.000Z',
  });
});

test('nothing is active once the alarm is over', () => {
  follow({ ...session, phase: 'ringing' });
  expect(follow(null)).toBeNull();
});
