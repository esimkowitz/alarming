import type { AlarmSession } from 'expo-alarm';

import { isUnderWay, moveFor } from './alarmScreen';

const session = (phase: AlarmSession['phase'], more: Partial<AlarmSession> = {}): AlarmSession => ({
  alarmId: 'a',
  phase,
  snoozesLeft: 0,
  challengesDone: 0,
  deadline: null,
  soundIsQuiet: false,
  asksForChallenge: false,
  ...more,
});

describe('moveFor', () => {
  it('opens the screen that an alarm needs over the page', () => {
    expect(moveFor(session('ringing'), '/')).toEqual({
      how: 'push',
      pathname: '/ringing/a',
      href: '/ringing/a',
    });
    expect(moveFor(session('challenge'), '/settings')).toEqual({
      how: 'push',
      pathname: '/challenge',
      href: '/challenge?alarmId=a',
    });
    expect(moveFor(session('check'), '/')).toEqual({
      how: 'push',
      pathname: '/awake',
      href: '/awake?alarmId=a',
    });
  });

  it('goes from one of its screens to the next without leaving the first below', () => {
    expect(moveFor(session('challenge'), '/ringing/a')).toMatchObject({ how: 'replace' });
  });

  it('stays on the right screen', () => {
    expect(moveFor(session('ringing'), '/ringing/a')).toBeNull();
    expect(moveFor(session('challenge'), '/challenge')).toBeNull();
  });

  it('leaves once the alarm needs nobody', () => {
    expect(moveFor(null, '/challenge')).toEqual({ how: 'leave' });
    expect(moveFor(session('waiting'), '/awake')).toEqual({ how: 'leave' });
  });

  it('leaves other pages alone', () => {
    expect(moveFor(null, '/alarm/new')).toBeNull();
    expect(moveFor(session('waiting'), '/')).toBeNull();
  });
});

describe('isUnderWay', () => {
  const now = Date.now();

  it('is true while an alarm rings or waits for an answer', () => {
    expect(isUnderWay(session('ringing'), now)).toBe(true);
    expect(isUnderWay(session('challenge', { deadline: now + 1000 }), now)).toBe(true);
    expect(isUnderWay(session('check', { deadline: now + 1000 }), now)).toBe(true);
  });

  it('is false for what may be left over from an earlier morning', () => {
    expect(isUnderWay(session('challenge', { deadline: now - 1000 }), now)).toBe(false);
  });

  it('is false when nobody is needed', () => {
    expect(isUnderWay(null, now)).toBe(false);
    expect(isUnderWay(session('waiting', { deadline: now + 1000 }), now)).toBe(false);
  });
});
