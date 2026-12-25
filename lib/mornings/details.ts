import { CHALLENGE_INFO } from '../challenges/info';
import type { MorningMotion, WakeLogRow } from '../db/schema';
import type { Challenge, ChallengeLevel, ChallengeResult, ChallengeType } from '../types';
import { count } from '../utils/time';
import { byMorning, localTime, median, toMorning, type DateKey, type Morning } from './stats';

/** Every time here is in milliseconds. */

interface Solved {
  /** What the alarm asked for */
  type: ChallengeType;
  /** Null for challenges that have none */
  level: ChallengeLevel | null;
  /** Since Stop was pressed, or since the challenge before it */
  time: number | null;
  mistakes: number | null;
  /** Why something else was solved in its place. Then the time and mistakes are about that. */
  fallback: NonNullable<ChallengeResult['fallback']>['reason'] | null;
}

export interface MorningDetails extends Morning {
  /** From the first ring. Null if someone did not get up, or the ring is not known. */
  getUp: number | null;
  snoozes: number;
  snoozing: number;
  solved: Solved[];
  /** The wake-up check. Null if there was none, or it is not over. */
  check: 'answered' | 'missed' | null;
  /** Null if the phone's motion was not looked at */
  motion: {
    /** From the first ring to the first steps. Null is unknown: the phone may have stayed behind. */
    outOfBed: number | null;
    wentBack: boolean;
  } | null;
}

function solvedIn(rows: WakeLogRow[]): Solved[] {
  let startedAt = rows.find(({ kind }) => kind === 'stopped')?.at ?? null;
  return rows.flatMap((row) => {
    if (row.kind !== 'solved') return [];
    const time = startedAt === null ? null : row.at - startedAt;
    startedAt = row.at;
    if (!row.challenge) return []; // The alarm was deleted before this was copied

    const { type, level } = JSON.parse(row.challenge) as Pick<Challenge, 'type' | 'level'>;
    const fallback = row.fallback
      ? (JSON.parse(row.fallback) as NonNullable<ChallengeResult['fallback']>)
      : null;
    return {
      type,
      level: CHALLENGE_INFO[type].levels ? level : null,
      time,
      mistakes: row.mistakes,
      fallback: fallback?.reason ?? null,
    };
  });
}

function checkIn(rows: WakeLogRow[]): MorningDetails['check'] {
  const afterUp = rows.slice(rows.findIndex(({ kind }) => kind === 'up') + 1);
  if (afterUp.length === rows.length) return null;
  if (afterUp.some(({ kind }) => kind === 'missed')) return 'missed';
  return afterUp.some(({ kind }) => kind === 'awake') ? 'answered' : null;
}

/** @param log - Oldest first */
export function toDetails(log: WakeLogRow[], motions: MorningMotion[] = []): MorningDetails[] {
  const motionOf = new Map(motions.map((motion) => [motion.morningId, motion]));

  return byMorning(log).map((rows) => {
    const morning = toMorning(rows);
    const motion = motionOf.get(morning.id);
    const { outcome, upAt, rangAt } = morning;
    // The history may have been deleted while it rang
    const isWhole = rows[0].kind === 'rang';
    const snoozes = rows.flatMap(({ kind, at }, index) =>
      kind === 'snoozed' ? { index, at } : []
    );
    return {
      ...morning,
      getUp: isWhole && outcome === 'up' && upAt !== null ? upAt - rangAt : null,
      snoozes: snoozes.length,
      snoozing: sum(
        snoozes.map(({ index, at }) => {
          const next = rows.slice(index).find(({ kind }) => kind === 'rang');
          return next ? next.at - at : 0;
        })
      ),
      solved: solvedIn(rows),
      check: checkIn(rows),
      motion: motion
        ? {
            outOfBed: motion.firstStepsAt === null ? null : motion.firstStepsAt - rangAt,
            wentBack: motion.wentBackAt !== null,
          }
        : null,
    };
  });
}

const sum = (values: number[]) => values.reduce((total, value) => total + value, 0);
const average = (values: number[]) => (values.length > 0 ? sum(values) / values.length : null);
const present = <T>(value: T | null): value is T => value !== null;

const isOver = ({ outcome }: Morning) => outcome !== 'open';

/** The middle one. */
export const timeToGetUp = (mornings: MorningDetails[]) =>
  median(mornings.map(({ getUp }) => getUp).filter(present));

/** How many mornings each side of a comparison needs */
const ENOUGH = 10;

/** The last mornings against the same number before them. */
function lastTwo<T>(items: T[]): { before: T[]; now: T[] } | null {
  if (items.length < 2 * ENOUGH) return null;
  return { before: items.slice(-2 * ENOUGH, -ENOUGH), now: items.slice(-ENOUGH) };
}

export interface AlarmStats<T> {
  alarm: T;
  used: number;
  getUp: number | null;
  /** On an average morning */
  snoozes: number;
  /** The same for the last mornings, and those before */
  snoozeTrend: { before: number; now: number } | null;
}

/** Only for these alarms, so that a deleted one is gone at once. */
export function perAlarm<T extends { id: string }>(
  mornings: MorningDetails[],
  alarms: T[]
): AlarmStats<T>[] {
  const averageSnoozes = (some: MorningDetails[]) => average(some.map(({ snoozes }) => snoozes))!;

  return alarms.flatMap((alarm) => {
    const own = mornings.filter((morning) => morning.alarmId === alarm.id && isOver(morning));
    if (own.length === 0) return [];
    const recent = lastTwo(own);
    return {
      alarm,
      used: own.length,
      getUp: timeToGetUp(own),
      snoozes: averageSnoozes(own),
      snoozeTrend: recent && {
        before: averageSnoozes(recent.before),
        now: averageSnoozes(recent.now),
      },
    };
  });
}

export interface ChallengeStats {
  type: ChallengeType;
  level: ChallengeLevel | null;
  /** How often an alarm asked for it, also when something else was solved */
  count: number;
  time: number | null;
  /** On average. Null if they were not counted yet. */
  mistakes: number | null;
  checks: { missed: number; of: number };
  fallbacks: number;
  /** Or the tag. Replacing or moving it would help. */
  codeIsOftenMissing: boolean;
}

const TYPES = Object.keys(CHALLENGE_INFO) as ChallengeType[];
const LEVELS: (ChallengeLevel | null)[] = [null, 'easy', 'medium', 'hard'];

/** Only looks back a little, so that it goes away once the code is found again. */
const isOftenMissing = (solved: Solved[]) =>
  solved
    .slice(-10)
    .filter(({ fallback }) => fallback === 'codeMissing' || fallback === 'tagMissing').length >= 3;

export function perChallenge(mornings: MorningDetails[]): ChallengeStats[] {
  return TYPES.flatMap((type) =>
    LEVELS.flatMap((level) => {
      const isThis = (solved: Solved) => solved.type === type && solved.level === level;
      const all = mornings.flatMap(({ solved }) => solved.filter(isThis));
      if (all.length === 0) return [];

      // What was solved instead says nothing about this one
      const isAsAsked = (solved: Solved) => isThis(solved) && solved.fallback === null;
      const asAsked = all.filter(isAsAsked);
      const checks = mornings
        .filter(({ check, solved }) => check !== null && solved.some(isAsAsked))
        .map(({ check }) => check);

      return {
        type,
        level,
        count: all.length,
        time: median(asAsked.map(({ time }) => time).filter(present)),
        mistakes: average(asAsked.map(({ mistakes }) => mistakes).filter(present)),
        checks: { missed: checks.filter((check) => check === 'missed').length, of: checks.length },
        fallbacks: all.length - asAsked.length,
        codeIsOftenMissing: isOftenMissing(all),
      };
    })
  );
}

export interface Overall {
  snoozing: number;
  fastest: { time: number; day: DateKey } | null;
  /** In days with an alarm */
  longestWithoutSnooze: number;
}

const dayOf = ({ rangAt, utcOffsetMinutes }: Morning) => localTime(rangAt, utcOffsetMinutes).day;

export function overall(mornings: MorningDetails[]): Overall {
  let fastest: Overall['fastest'] = null;
  const days = new Map<DateKey, boolean>();
  for (const morning of mornings.filter(isOver)) {
    const { getUp, snoozes } = morning;
    const day = dayOf(morning);
    if (getUp !== null && (!fastest || getUp < fastest.time)) fastest = { time: getUp, day };
    days.set(day, (days.get(day) ?? true) && getUp !== null && snoozes === 0);
  }

  let run = 0;
  let longestWithoutSnooze = 0;
  for (const day of [...days.keys()].sort()) {
    run = days.get(day) ? run + 1 : 0;
    longestWithoutSnooze = Math.max(longestWithoutSnooze, run);
  }

  return {
    snoozing: sum(mornings.map(({ snoozing }) => snoozing)),
    fastest,
    longestWithoutSnooze,
  };
}

export interface OutOfBed {
  /** Mornings with steps. The others say nothing, so they count for neither. */
  known: number;
  time: number | null;
  wentBack: number;
}

/** Null if the phone's motion was never looked at. */
export function outOfBed(mornings: MorningDetails[]): OutOfBed | null {
  const checked = mornings.map(({ motion }) => motion).filter(present);
  if (checked.length === 0) return null;

  const times = checked.map(({ outOfBed }) => outOfBed).filter(present);
  return {
    known: times.length,
    time: median(times),
    wentBack: checked.filter(({ wentBack }) => wentBack).length,
  };
}

type TimeOfDay = 'early' | 'middle' | 'late';

interface Pair<T> {
  fastest: { value: T; time: number };
  slowest: { value: T; time: number };
}

/** Each is null until there are enough mornings to compare. */
export interface Comparisons {
  challenges: Pair<ChallengeType> | null;
  trend: { before: number; now: number } | null;
  timesOfDay: Pair<TimeOfDay> | null;
  /** 0 is Sunday */
  weekdays: Pair<number> | null;
}

/** @param groupOf - Null leaves a morning out */
function compare<T>(
  mornings: MorningDetails[],
  groupOf: (morning: MorningDetails) => T | null
): Pair<T> | null {
  const groups = new Map<T, number[]>();
  for (const morning of mornings) {
    const value = groupOf(morning);
    if (value === null || morning.getUp === null) continue;
    groups.set(value, [...(groups.get(value) ?? []), morning.getUp]);
  }

  const sorted = [...groups]
    .filter(([, times]) => times.length >= ENOUGH)
    .map(([value, times]) => ({ value, time: median(times)! }))
    .sort((a, b) => a.time - b.time);
  return sorted.length > 1 ? { fastest: sorted[0], slowest: sorted.at(-1)! } : null;
}

/** With several challenges, or another one in its place, it is not clear which got someone up. */
const onlyChallenge = ({ solved }: MorningDetails) =>
  solved.length === 1 && solved[0].fallback === null ? solved[0].type : null;

function timeOfDay({ rangAt, utcOffsetMinutes }: Morning): TimeOfDay {
  const { minutes } = localTime(rangAt, utcOffsetMinutes);
  if (minutes < 7 * 60) return 'early';
  return minutes < 9 * 60 ? 'middle' : 'late';
}

/** Of the time to get up. */
export function comparisons(mornings: MorningDetails[]): Comparisons {
  const recent = lastTwo(mornings.filter(({ getUp }) => getUp !== null));
  return {
    challenges: compare(mornings, onlyChallenge),
    trend: recent && { before: timeToGetUp(recent.before)!, now: timeToGetUp(recent.now)! },
    timesOfDay: compare(mornings, timeOfDay),
    weekdays: compare(
      mornings,
      ({ rangAt, utcOffsetMinutes }) => localTime(rangAt, utcOffsetMinutes).weekday
    ),
  };
}

const TIMES_OF_DAY: Record<TimeOfDay, string> = {
  early: 'before 7 AM',
  middle: 'between 7 and 9 AM',
  late: 'from 9 AM on',
};

export const WEEKDAYS = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];

const wholeMinutes = (ms: number) => Math.round(ms / 60_000);

/** Null if it is not worth mentioning */
function difference(pair: Pair<unknown> | null): string | null {
  const minutes = pair ? wholeMinutes(pair.slowest.time - pair.fastest.time) : 0;
  return minutes > 0 ? count(minutes, 'minute') : null;
}

/** What stands out, in at most three sentences. */
export function sentences({ challenges, trend, timesOfDay, weekdays }: Comparisons): string[] {
  const found: string[] = [];

  const byChallenge = difference(challenges);
  if (challenges && byChallenge) {
    const [fast, slow] = [challenges.fastest, challenges.slowest].map(
      ({ value }) => CHALLENGE_INFO[value].name
    );
    found.push(`${fast} gets you up ${byChallenge} faster than ${slow}.`);
  }

  const change = trend ? wholeMinutes(Math.abs(trend.now - trend.before)) : 0;
  if (trend && change > 0) {
    const direction = trend.now < trend.before ? 'faster' : 'slower';
    found.push(
      `Your last ${ENOUGH} mornings were ${count(change, 'minute')} ${direction} than the ${ENOUGH} before.`
    );
  }

  const byTime = difference(timesOfDay);
  if (timesOfDay && byTime) {
    const [fast, slow] = [timesOfDay.fastest, timesOfDay.slowest].map(
      ({ value }) => TIMES_OF_DAY[value]
    );
    found.push(`Alarms ${fast} get you up ${byTime} faster than alarms ${slow}.`);
  }

  if (weekdays && difference(weekdays)) {
    const [fast, slow] = [weekdays.fastest, weekdays.slowest].map(({ value }) => WEEKDAYS[value]);
    found.push(`You get up fastest on ${fast}s and slowest on ${slow}s.`);
  }

  return found.slice(0, 3);
}
