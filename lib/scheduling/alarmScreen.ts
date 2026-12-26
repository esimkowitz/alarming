import type { AlarmSession } from 'expo-alarm';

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
