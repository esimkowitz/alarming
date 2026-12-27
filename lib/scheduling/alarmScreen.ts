import type { AlarmSession } from 'expo-alarm';
import type { ImperativeRouter } from 'expo-router';

/** The screens that open because of an alarm */
const ALARM_SCREENS = ['/ringing', '/challenge', '/awake'];

/**
 * How to get to the screen that an alarm needs, or away from one that nothing needs any more.
 *
 * @param at - The page that is open, or that the app is on its way to
 * @returns Null if that is the right one
 */
export function moveFor(session: AlarmSession | null, at: string) {
  const target = screenFor(session);
  const onAlarmScreen = ALARM_SCREENS.some((path) => at.startsWith(path));
  if (!target) return onAlarmScreen ? { how: 'leave' as const } : null;
  if (at === target.pathname) return null;
  return { how: onAlarmScreen ? ('replace' as const) : ('push' as const), ...target };
}

/**
 * Opens the screen that an alarm needs, or leaves one that nothing needs any more.
 *
 * @param at - The page that is open
 * @param goingTo - Where the app was told to go and is not yet known to be
 * @param isHidden - iOS stalls a screen that opens or closes while the app is not on screen, and then
 *   shows no other until the app is started again. Nothing moves then; ask again once it is in front.
 * @returns Where it is on its way to now
 */
export function follow(
  router: Pick<ImperativeRouter, 'push' | 'replace' | 'back' | 'canGoBack'>,
  session: AlarmSession | null,
  at: string,
  goingTo: string | null,
  isHidden = false
): string | null {
  if (isHidden) return goingTo;
  const move = moveFor(session, goingTo ?? at);
  if (!move) return goingTo;
  if (move.how === 'leave') {
    // Return to wherever the alarm interrupted, such as an unsaved alarm. `canGoBack` does not know
    // of a screen that is still on its way, but a `back` waits its turn and closes it.
    if (goingTo || router.canGoBack()) router.back();
    else router.replace('/');
    return '/';
  }
  router[move.how](move.href);
  return move.pathname;
}

/**
 * Whether an alarm certainly needs its screen. The engine still reports a challenge that nobody
 * finished hours ago, until the next sync ends it.
 */
export function isUnderWay(session: AlarmSession | null, now = Date.now()): boolean {
  if (!session || session.phase === 'waiting') return false;
  return session.phase === 'ringing' || (session.deadline ?? 0) > now;
}

function screenFor(session: AlarmSession | null) {
  if (!session || session.phase === 'waiting') return null;
  const { alarmId, phase } = session;
  if (phase === 'ringing') {
    return { pathname: `/ringing/${alarmId}`, href: `/ringing/${alarmId}` as const };
  }
  if (phase === 'check') {
    return { pathname: '/awake', href: `/awake?alarmId=${alarmId}` as const };
  }
  return { pathname: '/challenge', href: `/challenge?alarmId=${alarmId}` as const };
}
