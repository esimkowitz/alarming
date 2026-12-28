import type { AlarmSession } from 'expo-alarm';

import { follow, isUnderWay, moveFor } from './alarmScreen';

const session = (phase: AlarmSession['phase'], more: Partial<AlarmSession> = {}): AlarmSession => ({
  alarmId: 'a',
  phase,
  snoozesLeft: 0,
  challengesDone: 0,
  deadline: null,
  soundIsQuiet: false,
  soundInChallenge: false,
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

/** Like expo-router: a move waits for the next render, and `canGoBack` does not count it before */
function fakeRouter(...stack: string[]) {
  const queue: (() => void)[] = [];
  const page = (href: unknown) => String(href).split('?')[0];
  return {
    stack,
    push: (href: unknown) => void queue.push(() => stack.push(page(href))),
    replace: (href: unknown) => void queue.push(() => stack.splice(-1, 1, page(href))),
    back: () => void queue.push(() => stack.pop()),
    canGoBack: () => stack.length > 1,
    render: () => queue.splice(0).forEach((move) => move()),
  };
}

describe('follow', () => {
  it('closes a screen that is no longer needed before it has opened', () => {
    const router = fakeRouter('/');
    const goingTo = follow(router, session('ringing'), '/', null);
    // Snoozed at once, so both arrive before anything is drawn
    follow(router, null, '/', goingTo);
    router.render();

    expect(router.stack).toEqual(['/']);
  });

  it('opens and closes nothing while the app is hidden', () => {
    const closed = fakeRouter('/');
    const open = fakeRouter('/', '/ringing/a');

    expect(follow(closed, session('ringing'), '/', null, true)).toBeNull();
    expect(follow(open, null, '/ringing/a', null, true)).toBeNull();
    closed.render();
    open.render();

    expect(closed.stack).toEqual(['/']);
    expect(open.stack).toEqual(['/', '/ringing/a']);
  });

  it('returns to the page that the alarm interrupted', () => {
    const router = fakeRouter('/', '/alarm/new');
    follow(router, session('ringing'), '/alarm/new', null);
    router.render();
    follow(router, null, '/ringing/a', null);
    router.render();

    expect(router.stack).toEqual(['/', '/alarm/new']);
  });

  it('goes home from an alarm screen with nothing below it', () => {
    const router = fakeRouter('/challenge');
    follow(router, null, '/challenge', null);
    router.render();

    expect(router.stack).toEqual(['/']);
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
