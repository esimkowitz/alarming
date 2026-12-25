import type { Alarm } from '../types';
import { joinNames } from './text';
import { count } from './time';

type Schedule = Pick<Alarm, 'hour' | 'minute' | 'repeatDays' | 'enabled'>;

const MINUTE = 60_000;
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const FULL_DAYS = [
  'Sundays',
  'Mondays',
  'Tuesdays',
  'Wednesdays',
  'Thursdays',
  'Fridays',
  'Saturdays',
];

/** When an alarm rings next, as if it were on. */
export function nextRing({ hour, minute, repeatDays }: Schedule, now: Date): Date {
  for (let days = 0; days <= 7; days++) {
    // Built from its parts, so that it stays right when the clocks change
    const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() + days, hour, minute);
    const isRingDay = repeatDays.length === 0 || repeatDays.includes(date.getDay());
    if (date > now && isRingDay) return date;
  }
  throw new Error('An alarm always rings within a week');
}

/**
 * The first enabled alarm to ring.
 *
 * @param snoozes - A snoozed alarm rings again when its snooze ends, not by its schedule
 */
export function nextAlarm<T extends Schedule & { id?: string }>(
  alarms: T[],
  now: Date,
  snoozes: { alarmId: string; until: number }[] = []
): { alarm: T; at: Date } | null {
  return alarms
    .filter((alarm) => alarm.enabled)
    .map((alarm) => {
      const snooze = snoozes.find(
        ({ alarmId, until }) => alarmId === alarm.id && until > now.getTime()
      );
      return { alarm, at: snooze ? new Date(snooze.until) : nextRing(alarm, now) };
    })
    .reduce<{ alarm: T; at: Date } | null>(
      (first, next) => (first && first.at <= next.at ? first : next),
      null
    );
}

/** "14 hours 20 min". Leaves out what does not matter that far ahead. */
export function describeWait(ms: number): string {
  const minutes = Math.floor(ms / MINUTE);
  if (minutes < 1) return 'less than a minute';
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);
  const parts =
    days > 0
      ? [count(days, 'day'), hours % 24 > 0 && count(hours % 24, 'hour')]
      : [hours > 0 && count(hours, 'hour'), minutes % 60 > 0 && `${minutes % 60} min`];
  return parts.filter(Boolean).join(' ');
}

/** When an alarm rings, to follow its name: "Work, weekdays". */
export function describeDays(alarm: Schedule, now: Date): string {
  const { enabled, repeatDays } = alarm;
  if (!enabled) return 'off';
  if (repeatDays.length === 0) {
    return nextRing(alarm, now).getDate() === now.getDate() ? 'today' : 'tomorrow';
  }

  // Weeks start on Monday here, so that a weekend stays together
  const days = [...repeatDays].sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7));
  const key = days.join('');
  if (key === '1234560') return 'every day';
  if (key === '12345') return 'weekdays';
  if (key === '60') return 'weekends';
  if (days.length === 1) return FULL_DAYS[days[0]];
  return joinNames(days.map((day) => DAYS[day]));
}

/** The day of a ring within a week, to say goodbye with: "tomorrow", "Monday". */
export function describeDay(at: Date, now: Date): string {
  // Counted at noon, as a day can have 23 or 25 hours
  const noon = (date: Date) =>
    new Date(date.getFullYear(), date.getMonth(), date.getDate(), 12).getTime();
  const days = Math.round((noon(at) - noon(now)) / (24 * 60 * MINUTE));
  if (days === 0) return 'today';
  if (days === 1) return 'tomorrow';
  const name = FULL_DAYS[at.getDay()].slice(0, -1);
  return days < 7 ? name : `next ${name}`;
}
