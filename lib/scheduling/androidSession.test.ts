import {
  finishChallenge as finishNative,
  getPendingChallengeAlarmId,
  getRingingAlarmId,
  scheduleChallengeSnooze,
} from 'expo-alarm';

import { useActiveAlarmStore } from '../stores/activeAlarm';
import { useAlarmsStore } from '../stores/alarms';
import type { Alarm } from '../types';
import { alarmFired, challengeStarted, resumeAlarm } from './androidSession';
import { finishChallenge } from './challenge.android';

jest.mock('expo-router', () => ({ router: { canDismiss: () => false, replace: jest.fn() } }));

const work = {
  id: 'work',
  soundId: 'bell',
  challenges: [{ type: 'math', level: 'easy', targetIds: [] }],
} as unknown as Alarm;
const nap = { id: 'nap', soundId: 'vibes', challenges: [] } as unknown as Alarm;

const active = () => useActiveAlarmStore.getState().activeAlarm;

beforeEach(() => {
  jest.clearAllMocks();
  jest.mocked(getRingingAlarmId).mockReturnValue(null);
  jest.mocked(getPendingChallengeAlarmId).mockReturnValue(null);
  jest.mocked(scheduleChallengeSnooze).mockResolvedValue(undefined);
  useAlarmsStore.setState({ alarms: [work, nap] });
  useActiveAlarmStore.setState({ activeAlarm: null });
});

describe('when the app starts', () => {
  test('nothing is shown if no alarm needs it', () => {
    expect(resumeAlarm()).toBeNull();
    expect(active()).toBeNull();
  });

  test('an alarm that is ringing already gets its screen', () => {
    jest.mocked(getRingingAlarmId).mockReturnValue('nap');

    expect(resumeAlarm()).toEqual({ screen: 'ringing', alarmId: 'nap' });
    expect(active()).toMatchObject({ alarmId: 'nap', inChallengeMode: false });
  });

  test('a challenge goes on, and the alarm still rings again if it is ignored', () => {
    jest.mocked(getPendingChallengeAlarmId).mockReturnValue('work');

    expect(resumeAlarm()).toEqual({ screen: 'challenge', alarmId: 'work' });
    expect(active()?.challengeDeadline).not.toBeNull();
    expect(scheduleChallengeSnooze).toHaveBeenCalledWith('work', 'bell');
  });

  test('challenges that are done stay done', () => {
    alarmFired('work');
    challengeStarted('work');
    useActiveAlarmStore.getState().finishChallenge();
    jest.mocked(getPendingChallengeAlarmId).mockReturnValue('work');

    resumeAlarm();
    expect(active()?.challengesDone).toBe(1);
  });

  test('ringing again after a challenge comes before the challenge, without a snooze', () => {
    jest.mocked(getPendingChallengeAlarmId).mockReturnValue('work');
    jest.mocked(getRingingAlarmId).mockReturnValue('work');

    expect(resumeAlarm()).toEqual({ screen: 'ringing', alarmId: 'work' });
    expect(active()).toMatchObject({ inChallengeMode: true, challengeDeadline: null });
  });

  test('a deleted alarm is not shown', () => {
    jest.mocked(getRingingAlarmId).mockReturnValue('gone');
    jest.mocked(getPendingChallengeAlarmId).mockReturnValue('gone');

    expect(resumeAlarm()).toBeNull();
  });
});

test('running out of time in a challenge brings the ringing screen back', () => {
  alarmFired('work');
  challengeStarted('work');
  // Android keeps this until the challenge is finished
  jest.mocked(getPendingChallengeAlarmId).mockReturnValue('work');

  expect(alarmFired('work')).toEqual({ screen: 'ringing', alarmId: 'work' });
  expect(active()).toMatchObject({ inChallengeMode: true, challengeDeadline: null });
});

test('the last challenge ends the alarm, and it does not ring again', async () => {
  alarmFired('work');
  await finishChallenge('work', 0, true, { mistakes: 2 });

  expect(finishNative).toHaveBeenCalledWith('work', 0, '{"mistakes":2}');
  expect(active()).toBeNull();
});

test('each challenge goes to the wake log, and the alarm goes on until the last', async () => {
  alarmFired('work');
  challengeStarted('work');
  await finishChallenge('work', 0, false, { mistakes: 0 });

  expect(finishNative).toHaveBeenCalledWith('work', 0, '{"mistakes":0}');
  expect(active()?.challengesDone).toBe(1);
});
