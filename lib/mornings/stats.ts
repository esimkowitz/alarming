import type { WakeLogRow } from '../db/schema';
import { MINUTE_MS } from '../utils/time';

export interface Morning {
  id: string;
  /** Null once a deleted alarm is forgotten */
  alarmId: string | null;
  /** Milliseconds since 1970 */
  rangAt: number;
  upAt: number | null;
  utcOffsetMinutes: number;
  /** `open` while the alarm is not over yet */
  outcome: 'up' | 'gaveIn' | 'open';
}

export interface Day {
  outcome: Morning['outcome'];
  /** Minutes after midnight */
  upAt: number | null;
}

/** '2026-12-01', so that sorting them as text sorts them by date */
export type DateKey = string;

const pad = (value: number) => String(value).padStart(2, '0');

export const dateKey = (year: number, month: number, day: number): DateKey =>
  `${year}-${pad(month + 1)}-${pad(day)}`;

/** The year, month and day that `dateKey` was given */
export function fromDateKey(key: DateKey): [year: number, month: number, day: number] {
  const [year, month, day] = key.split('-').map(Number);
  return [year, month - 1, day];
}

/** What a clock showed at that moment, where the alarm rang. */
export function localTime(at: number, utcOffsetMinutes: number) {
  const date = new Date(at + utcOffsetMinutes * MINUTE_MS);
  return {
    day: dateKey(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()),
    minutes: date.getUTCHours() * 60 + date.getUTCMinutes(),
    /** 0 is Sunday */
    weekday: date.getUTCDay(),
  };
}

function outcomeOf(kinds: Set<WakeLogRow['kind']>): Morning['outcome'] {
  // Also after getting up, when nobody answers the wake-up check
  if (kinds.has('missed')) return 'gaveIn';
  if (kinds.has('up')) return 'up';
  return kinds.has('switchedOff') ? 'gaveIn' : 'open';
}

/** @param rows - Everything that happened that morning, oldest first */
export function toMorning(rows: WakeLogRow[]): Morning {
  return {
    id: rows[0].morningId,
    alarmId: rows[0].alarmId,
    rangAt: rows[0].at,
    upAt: rows.find(({ kind }) => kind === 'up')?.at ?? null,
    utcOffsetMinutes: rows[0].utcOffsetMinutes,
    outcome: outcomeOf(new Set(rows.map(({ kind }) => kind))),
  };
}

/** @param log - Oldest first */
export function byMorning(log: WakeLogRow[]): WakeLogRow[][] {
  const mornings = new Map<string, WakeLogRow[]>();
  for (const row of log) {
    const morning = mornings.get(row.morningId);
    if (morning) morning.push(row);
    else mornings.set(row.morningId, [row]);
  }
  return [...mornings.values()];
}

/** Days with an alarm. With several, getting up for one of them is enough. */
export function toDays(mornings: Morning[]): Map<DateKey, Day> {
  const days = new Map<DateKey, Day>();
  for (const { rangAt, upAt, utcOffsetMinutes, outcome } of mornings) {
    const { day } = localTime(rangAt, utcOffsetMinutes);
    const known = days.get(day);

    if (outcome === 'up' && upAt !== null) {
      const { minutes } = localTime(upAt, utcOffsetMinutes);
      if (known?.outcome !== 'up') days.set(day, { outcome, upAt: minutes });
    } else if (!known || (known.outcome === 'gaveIn' && outcome === 'open')) {
      days.set(day, { outcome, upAt: null });
    }
  }
  return days;
}

/** The days, earliest first */
export const sortedDays = (days: Map<DateKey, unknown>): DateKey[] => [...days.keys()].sort();

/** How many are true in a row at the end, and at the most. */
export function runs(days: boolean[]): { current: number; longest: number } {
  let current = 0;
  let longest = 0;
  for (const isGood of days) {
    current = isGood ? current + 1 : 0;
    longest = Math.max(longest, current);
  }
  return { current, longest };
}

/** In days on which someone got up for an alarm. Days with none are not counted, nor held against them. */
export function streaks(days: Map<DateKey, Day>): { current: number; longest: number } {
  const over = sortedDays(days)
    .map((key) => days.get(key)!.outcome)
    .filter((outcome) => outcome !== 'open');
  return runs(over.map((outcome) => outcome === 'up'));
}

/** The streak as a widget gets it, which adds the mornings that the app has not seen yet. */
export function widgetStreak(days: Map<DateKey, Day>) {
  const day = sortedDays(days)
    .reverse()
    .find((key) => days.get(key)!.outcome !== 'open');
  return { ...streaks(days), day: day ?? null, dayUp: !!day && days.get(day)!.outcome === 'up' };
}

/** The middle one, or the lower of two. */
export const median = (values: number[]): number | null =>
  [...values].sort((a, b) => a - b).at(Math.floor((values.length - 1) / 2)) ?? null;

/** The middle of the last 30 times, in minutes after midnight. */
export function usualTime(days: Map<DateKey, Day>): number | null {
  const times = sortedDays(days)
    .flatMap((key) => days.get(key)!.upAt ?? [])
    .slice(-30);
  return median(times);
}

/** The days of a month, after empty places for the weekdays before it. Weeks start on Monday. */
export function monthCells(year: number, month: number): (DateKey | null)[] {
  const before = (new Date(year, month, 1).getDay() + 6) % 7;
  const length = new Date(year, month + 1, 0).getDate();
  return [
    ...Array.from({ length: before }, () => null),
    ...Array.from({ length }, (_, index) => dateKey(year, month, index + 1)),
  ];
}
