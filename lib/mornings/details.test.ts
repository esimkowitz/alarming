import type { MorningMotion, WakeLogRow } from '../db/schema';
import type { ChallengeLevel, ChallengeType, FallbackReason } from '../types';
import {
  comparisons,
  outOfBed,
  overall,
  perAlarm,
  perChallenge,
  sentences,
  timeToGetUp,
  toDetails,
} from './details';
import { MINUTE_MS as MINUTE } from '../utils/time';
import { morning } from './testLog';

const details = (...rows: WakeLogRow[][]) => toDetails(rows.flat());

/** What a row says about a solved challenge */
const asked = (
  type: ChallengeType,
  {
    level = 'easy',
    mistakes = null,
    instead,
  }: { level?: ChallengeLevel; mistakes?: number | null; instead?: FallbackReason } = {}
) => ({
  challenge: JSON.stringify({ type, level }),
  mistakes,
  fallback: instead ? JSON.stringify({ type: 'math', level: 'medium', reason: instead }) : null,
});

/** `count` mornings in a row from this date, each taking this many minutes */
const upAfter = (minutes: number, count: number, from = 1, hour = 7, options = {}) =>
  Array.from({ length: count }, (_, index) =>
    morning(from + index, [`${hour}:00 rang`, `${hour}:${minutes} up`], options)
  ).flat();

/** The same with one challenge */
const solvedAfter = (type: ChallengeType, minutes: number, count: number, from: number) =>
  Array.from({ length: count }, (_, index) =>
    morning(from + index, [
      '7:00 rang',
      '7:01 stopped',
      [`7:${minutes} solved`, asked(type)],
      `7:${minutes} up`,
    ])
  ).flat();

describe('time to get up', () => {
  test('nothing yet', () => {
    expect(timeToGetUp(details())).toBeNull();
  });

  test('is the middle one, so that one bad morning does not change it', () => {
    const mornings = details(upAfter(2, 1, 1), upAfter(50, 1, 2), upAfter(4, 1, 3));
    expect(timeToGetUp(mornings)).toBe(4 * MINUTE);
  });

  test('counts from the first ring, with snoozes', () => {
    const snoozed = morning(1, ['7:00 rang', '7:01 snoozed', '7:11 rang', '7:12 up']);
    expect(timeToGetUp(details(snoozed))).toBe(12 * MINUTE);
  });

  test('leaves out mornings that were given up, also after getting up', () => {
    const missed = morning(1, ['7:00 rang', '7:20 missed']);
    const backToBed = morning(2, ['7:00 rang', '7:04 up', '7:09 rang', '7:29 missed']);
    expect(timeToGetUp(details(missed, backToBed))).toBeNull();
  });

  test('is not known if the history was deleted after the first ring', () => {
    expect(timeToGetUp(details(morning(1, ['7:03 stopped', '7:04 up'])))).toBeNull();
    expect(timeToGetUp(details(morning(1, ['7:04 up'])))).toBeNull();
  });

  test('is the same after a flight', () => {
    const [rang, up] = morning(1, ['7:00 rang', '7:04 up'], { utcOffsetMinutes: 60 });
    expect(timeToGetUp(details([rang, { ...up, utcOffsetMinutes: -300 }]))).toBe(4 * MINUTE);
  });
});

describe('per alarm', () => {
  const work = { id: 'a' };
  const gym = { id: 'b' };

  test('use, time to get up and snoozes', () => {
    const mornings = details(
      morning(1, [
        '7:00 rang',
        '7:01 snoozed',
        '7:11 rang',
        '7:12 snoozed',
        '7:22 rang',
        '7:24 up',
      ]),
      morning(2, ['7:00 rang', '7:04 up']),
      morning(3, ['6:00 rang', '6:20 missed'], { alarmId: 'b' }),
      morning(4, ['7:00 rang', '7:01 stopped'])
    );
    expect(perAlarm(mornings, [work, gym])).toEqual([
      { alarm: work, used: 2, getUp: 4 * MINUTE, snoozes: 1, snoozeTrend: null },
      { alarm: gym, used: 1, getUp: null, snoozes: 0, snoozeTrend: null },
    ]);
  });

  test('leaves out alarms that were never used, or are deleted', () => {
    const mornings = details(upAfter(4, 1), upAfter(4, 1, 2, 7, { alarmId: null }));
    expect(perAlarm(mornings, [gym])).toEqual([]);
  });

  test('compares snoozes once there are 10 mornings on each side', () => {
    const snoozed = (count: number, from: number) =>
      Array.from({ length: count }, (_, index) =>
        morning(from + index, ['7:00 rang', '7:01 snoozed', '7:11 rang', '7:12 up'])
      ).flat();

    expect(perAlarm(details(snoozed(9, 1), upAfter(4, 10, 10)), [work])[0].snoozeTrend).toBeNull();
    expect(perAlarm(details(snoozed(10, 1), upAfter(4, 10, 11)), [work])[0].snoozeTrend).toEqual({
      before: 1,
      now: 0,
    });
  });
});

describe('per challenge', () => {
  test('a chain counts each from when the one before was solved', () => {
    const chain = morning(1, [
      '7:00 rang',
      '7:01 stopped',
      ['7:02 solved', asked('math', { level: 'hard', mistakes: 2 })],
      ['7:05 solved', asked('memory', { mistakes: 0 })],
      '7:05 up',
    ]);
    expect(perChallenge(details(chain))).toMatchObject([
      { type: 'math', level: 'hard', time: MINUTE, mistakes: 2 },
      { type: 'memory', level: 'easy', time: 3 * MINUTE, mistakes: 0 },
    ]);
  });

  test('ringing again during a challenge does not start its time over', () => {
    const slow = morning(1, [
      '7:00 rang',
      '7:01 stopped',
      '7:02 rang',
      '7:03 stopped',
      ['7:04 solved', asked('math')],
      '7:04 up',
    ]);
    expect(perChallenge(details(slow))[0].time).toBe(3 * MINUTE);
  });

  test('levels are apart, except for challenges that have none', () => {
    const solved = (date: number, type: ChallengeType, level: ChallengeLevel) =>
      morning(date, [
        '7:00 rang',
        '7:01 stopped',
        ['7:02 solved', asked(type, { level })],
        '7:02 up',
      ]);
    const all = details(
      solved(1, 'math', 'hard'),
      solved(2, 'qr', 'hard'),
      solved(3, 'math', 'easy'),
      solved(4, 'qr', 'easy')
    );
    expect(perChallenge(all)).toMatchObject([
      { type: 'math', level: 'easy', count: 1 },
      { type: 'math', level: 'hard', count: 1 },
      { type: 'qr', level: null, count: 2 },
    ]);
  });

  test('mistakes that were not counted yet are left out', () => {
    const solved = (date: number, mistakes: number | null) =>
      morning(date, ['7:01 stopped', ['7:02 solved', asked('math', { mistakes })], '7:02 up']);
    expect(perChallenge(details(solved(1, null)))[0].mistakes).toBeNull();
    expect(perChallenge(details(solved(1, null), solved(2, 1), solved(3, 2)))[0].mistakes).toBe(
      1.5
    );
  });

  test('what was solved instead says nothing about the challenge itself', () => {
    const solved = (date: number, instead?: FallbackReason) =>
      morning(date, [
        '7:00 rang',
        '7:01 stopped',
        [
          instead ? '7:09 solved' : '7:02 solved',
          asked('qr', { mistakes: instead ? 5 : 1, instead }),
        ],
        '7:09 up',
        '7:14 rang',
        instead ? '7:34 missed' : '7:15 awake',
      ]);
    expect(perChallenge(details(solved(1), solved(2, 'cameraOff')))).toEqual([
      {
        type: 'qr',
        level: null,
        count: 2,
        time: MINUTE,
        mistakes: 1,
        checks: { missed: 0, of: 1 },
        fallbacks: 1,
        codeIsOftenMissing: false,
      },
    ]);
  });

  test('a missed wake-up check counts for each challenge of the chain', () => {
    const chain = (date: number, end: string) =>
      morning(date, [
        '7:01 stopped',
        ['7:02 solved', asked('math')],
        ['7:03 solved', asked('memory')],
        '7:03 up',
        '7:08 rang',
        end,
      ]);
    // The third is still waiting for its check
    const mornings = details(
      chain(1, '7:28 missed'),
      chain(2, '7:09 awake'),
      chain(3, '7:08 stopped')
    );
    expect(perChallenge(mornings).map(({ checks }) => checks)).toEqual([
      { missed: 1, of: 2 },
      { missed: 1, of: 2 },
    ]);
  });

  test('a code is often missing after 3 of the last 10 times, and not once that is long ago', () => {
    const scans = (count: number, from: number, instead?: FallbackReason) =>
      Array.from({ length: count }, (_, index) =>
        morning(from + index, [
          '7:01 stopped',
          ['7:02 solved', asked('qr', { instead })],
          '7:02 up',
        ])
      ).flat();
    const isOften = (...rows: WakeLogRow[][]) =>
      perChallenge(details(...rows))[0].codeIsOftenMissing;

    expect(isOften(scans(2, 1, 'codeMissing'))).toBe(false);
    expect(isOften(scans(3, 1, 'codeMissing'), scans(7, 4))).toBe(true);
    expect(isOften(scans(3, 1, 'codeMissing'), scans(8, 4))).toBe(false);
    expect(isOften(scans(5, 1, 'cameraOff'))).toBe(false);
    expect(isOften(scans(3, 1, 'tagMissing'))).toBe(true);
  });
});

describe('overall', () => {
  test('nothing yet', () => {
    expect(overall(details())).toEqual({ snoozing: 0, fastest: null, longestWithoutSnooze: 0 });
  });

  test('snoozing lasts until the next ring', () => {
    const mornings = details(
      morning(1, [
        '7:00 rang',
        '7:01 snoozed',
        '7:11 rang',
        '7:12 snoozed',
        '7:22 rang',
        '7:24 up',
      ]),
      // Got up before the snooze was over
      morning(2, ['7:00 rang', '7:01 snoozed', '7:05 switchedOff'])
    );
    expect(overall(mornings).snoozing).toBe(20 * MINUTE);
  });

  test('the fastest morning, on the date where the alarm rang', () => {
    const mornings = details(
      upAfter(4, 1),
      morning(2, ['7:00 rang', '7:01 up'], { utcOffsetMinutes: 600 })
    );
    expect(overall(mornings).fastest).toEqual({ time: MINUTE, day: '2026-12-02' });
  });

  test('the longest run of days without a snooze', () => {
    const snoozed = morning(3, ['7:00 rang', '7:01 snoozed', '7:11 rang', '7:12 up']);
    const missed = morning(6, ['7:00 rang', '7:20 missed']);
    // Two alarms on one day are one morning
    const second = morning(4, ['8:00 rang', '8:01 up']);
    const mornings = details(upAfter(4, 2, 1), snoozed, upAfter(4, 2, 4), second, missed);
    expect(overall(mornings).longestWithoutSnooze).toBe(2);
  });
});

describe('comparisons', () => {
  test('nothing yet', () => {
    expect(comparisons(details())).toEqual({
      challenges: null,
      trend: null,
      timesOfDay: null,
      weekdays: null,
    });
  });

  test('the last 10 mornings against the 10 before', () => {
    expect(comparisons(details(upAfter(8, 9), upAfter(5, 10, 10))).trend).toBeNull();
    expect(comparisons(details(upAfter(8, 10), upAfter(5, 10, 11))).trend).toEqual({
      before: 8 * MINUTE,
      now: 5 * MINUTE,
    });
  });

  test('challenges, once two of them have 10 mornings', () => {
    const math = solvedAfter('math', 9, 10, 1);
    expect(comparisons(details(math, solvedAfter('qr', 5, 9, 11))).challenges).toBeNull();
    expect(comparisons(details(math, solvedAfter('qr', 5, 10, 11))).challenges).toEqual({
      fastest: { value: 'qr', time: 5 * MINUTE },
      slowest: { value: 'math', time: 9 * MINUTE },
    });
  });

  test('a chain or a fallback does not say which challenge got someone up', () => {
    const math = solvedAfter('math', 9, 10, 1);
    const chains = Array.from({ length: 10 }, (_, index) =>
      morning(11 + index, [
        '7:01 stopped',
        ['7:02 solved', asked('qr')],
        ['7:03 solved', asked('math')],
        '7:03 up',
      ])
    ).flat();
    const fallbacks = Array.from({ length: 10 }, (_, index) =>
      morning(21 + index, [
        '7:01 stopped',
        ['7:02 solved', asked('qr', { instead: 'noCodeLeft' })],
        '7:02 up',
      ])
    ).flat();
    expect(comparisons(details(math, chains, fallbacks)).challenges).toBeNull();
  });

  test('times of day: before 7, 7 to 9, and later', () => {
    const early = upAfter(3, 10, 1, 6);
    expect(comparisons(details(early, upAfter(9, 9, 11, 9))).timesOfDay).toBeNull();
    expect(
      comparisons(details(early, upAfter(5, 10, 11, 7), upAfter(9, 10, 21, 9))).timesOfDay
    ).toEqual({
      fastest: { value: 'early', time: 3 * MINUTE },
      slowest: { value: 'late', time: 9 * MINUTE },
    });
  });

  test('weekdays, where the alarm rang', () => {
    const weekly = (minutes: number, count: number, from: number) =>
      Array.from({ length: count }, (_, index) =>
        // Still the day before in UTC
        morning(from + 7 * index, ['7:00 rang', `7:${minutes} up`], { utcOffsetMinutes: 600 })
      ).flat();
    // 7 December 2026 is a Monday
    const byDate = (rows: WakeLogRow[]) => [...rows].sort((a, b) => a.at - b.at);
    expect(
      comparisons(toDetails(byDate([...weekly(3, 10, 7), ...weekly(8, 9, 11)]))).weekdays
    ).toBeNull();
    expect(
      comparisons(toDetails(byDate([...weekly(3, 10, 7), ...weekly(8, 10, 11)]))).weekdays
    ).toEqual({
      fastest: { value: 1, time: 3 * MINUTE },
      slowest: { value: 5, time: 8 * MINUTE },
    });
  });
});

describe('sentences', () => {
  const none = { challenges: null, trend: null, timesOfDay: null, weekdays: null };

  test('nothing without enough data', () => {
    expect(sentences(comparisons(details(upAfter(4, 9))))).toEqual([]);
  });

  test('challenges', () => {
    const challenges = {
      fastest: { value: 'qr' as const, time: 5 * MINUTE },
      slowest: { value: 'math' as const, time: 9 * MINUTE },
    };
    expect(sentences({ ...none, challenges })).toEqual([
      'Scan gets you up 4 minutes faster than Math.',
    ]);
  });

  test.each([
    [8, 5, 'Your last 10 mornings were 3 minutes faster than the 10 before.'],
    [5, 6, 'Your last 10 mornings were 1 minute slower than the 10 before.'],
  ])('the trend from %i to %i minutes', (before, now, text) => {
    const trend = { before: before * MINUTE, now: now * MINUTE };
    expect(sentences({ ...none, trend })).toEqual([text]);
  });

  test('times of day', () => {
    const timesOfDay = {
      fastest: { value: 'early' as const, time: 3 * MINUTE },
      slowest: { value: 'late' as const, time: 9 * MINUTE },
    };
    expect(sentences({ ...none, timesOfDay })).toEqual([
      'Alarms before 7 AM get you up 6 minutes faster than alarms from 9 AM on.',
    ]);
  });

  test('weekdays', () => {
    const weekdays = {
      fastest: { value: 1, time: 3 * MINUTE },
      slowest: { value: 5, time: 8 * MINUTE },
    };
    expect(sentences({ ...none, weekdays })).toEqual([
      'You get up fastest on Mondays and slowest on Fridays.',
    ]);
  });

  test('says nothing about less than half a minute', () => {
    const trend = { before: 5 * MINUTE, now: 5 * MINUTE + 20_000 };
    expect(sentences({ ...none, trend })).toEqual([]);
  });

  test('at most three', () => {
    const pair = <T>(fast: T, slow: T) => ({
      fastest: { value: fast, time: MINUTE },
      slowest: { value: slow, time: 9 * MINUTE },
    });
    const all = sentences({
      challenges: pair<ChallengeType>('qr', 'math'),
      trend: { before: 8 * MINUTE, now: 5 * MINUTE },
      timesOfDay: pair<'early' | 'late'>('early', 'late'),
      weekdays: pair(1, 5),
    });
    expect(all).toHaveLength(3);
  });
});

describe('out of bed', () => {
  const log = [1, 2, 3].flatMap((day) => morning(day, ['7:00 rang', '7:04 up']));
  const [first, second, third] = [0, 2, 4].map((index) => log[index]);

  /** What the phone saw, in minutes after the ring */
  const saw = (
    rang: WakeLogRow,
    steps: number | null,
    back: number | null = null
  ): MorningMotion => ({
    morningId: rang.morningId,
    firstStepsAt: steps === null ? null : rang.at + steps * MINUTE,
    wentBackAt: back === null ? null : rang.at + back * MINUTE,
    checkedAt: 0,
  });

  test('says nothing before any morning was checked', () => {
    expect(outOfBed(toDetails(log))).toBeNull();
  });

  test('is the middle time from the first ring to the first steps', () => {
    const motion = [saw(first, 2), saw(second, 30), saw(third, 6)];
    expect(outOfBed(toDetails(log, motion))).toEqual({
      known: 3,
      time: 6 * MINUTE,
      wentBack: 0,
    });
  });

  test('counts going back to bed', () => {
    const motion = [saw(first, 2, 4), saw(second, 3)];
    expect(outOfBed(toDetails(log, motion))).toMatchObject({ known: 2, wentBack: 1 });
  });

  test('a morning without steps is unknown, and not one in bed', () => {
    const motion = [saw(first, null), saw(second, 3)];
    expect(outOfBed(toDetails(log, motion))).toEqual({ known: 1, time: 3 * MINUTE, wentBack: 0 });
    expect(outOfBed(toDetails(log, [saw(first, null)]))).toEqual({
      known: 0,
      time: null,
      wentBack: 0,
    });
  });
});
