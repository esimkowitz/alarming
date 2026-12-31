import type { WakeLogRow } from '../db/schema';
import { toDetails } from './details';
import {
  dateKey,
  fromDateKey,
  monthCells,
  streaks,
  toDays,
  usualTime,
  widgetStreak,
} from './stats';
import { morning } from './testLog';

const up = (date: number) => morning(date, ['7:00 rang', '7:04 up']);
const missed = (date: number) => morning(date, ['7:00 rang', '7:20 missed']);
const daysOf = (...rows: WakeLogRow[][]) => toDays(toDetails(rows.flat()));

describe('one morning', () => {
  test.each<[string, string[], string]>([
    ['getting up', ['7:00 rang', '7:04 up'], 'up'],
    ['snoozing first', ['7:00 rang', '7:01 snoozed', '7:11 rang', '7:12 up'], 'up'],
    [
      'a wake-up check that was answered',
      ['7:00 rang', '7:04 up', '7:09 rang', '7:10 awake'],
      'up',
    ],
    ['still waiting for the wake-up check', ['7:00 rang', '7:04 up'], 'up'],
    ['a wake-up check nobody answered', ['7:00 rang', '7:04 up', '7:29 missed'], 'gaveIn'],
    ['never answering', ['7:00 rang', '7:20 missed'], 'gaveIn'],
    ['switching it off while snoozed', ['7:00 rang', '7:01 snoozed', '7:02 switchedOff'], 'gaveIn'],
    ['changing it before the wake-up check', ['7:00 rang', '7:04 up', '7:05 switchedOff'], 'up'],
    ['a challenge under way', ['7:00 rang', '7:01 stopped'], 'open'],
  ])('%s', (_name, events, outcome) => {
    expect(toDetails(morning(1, events))[0].outcome).toBe(outcome);
  });
});

test('a day has the time its first alarm got someone up', () => {
  const days = daysOf(
    morning(1, ['6:30 rang', '6:50 missed']),
    morning(1, ['7:00 rang', '7:04 up']),
    morning(1, ['15:00 rang', '15:01 up'])
  );
  expect(days.get('2026-12-01')).toEqual({ outcome: 'up', upAt: 7 * 60 + 4 });
});

test('a day belongs to the place where the alarm rang', () => {
  const days = daysOf(morning(1, ['7:00 rang', '7:04 up'], { utcOffsetMinutes: 540 }));
  expect(days.get('2026-12-01')?.upAt).toBe(7 * 60 + 4);
});

describe('streaks', () => {
  test('nothing yet', () => {
    expect(streaks(daysOf())).toEqual({ current: 0, longest: 0 });
  });

  test('days with no alarm do not break it', () => {
    expect(streaks(daysOf(up(1), up(2), up(7)))).toEqual({ current: 3, longest: 3 });
  });

  test('giving in starts it over', () => {
    expect(streaks(daysOf(up(1), up(2), up(3), missed(4), up(5)))).toEqual({
      current: 1,
      longest: 3,
    });
  });

  test('giving in today ends it', () => {
    expect(streaks(daysOf(up(1), up(2), missed(3)))).toEqual({ current: 0, longest: 2 });
  });

  test('an alarm that is not over yet changes nothing', () => {
    const open = morning(3, ['7:00 rang', '7:01 snoozed']);
    expect(streaks(daysOf(up(1), up(2), open))).toEqual({ current: 2, longest: 2 });
  });
});

test('the usual time is not thrown off by one late day', () => {
  const late = morning(3, ['11:00 rang', '11:30 up']);
  const early = morning(4, ['6:50 rang', '6:58 up']);
  expect(usualTime(daysOf(up(1), up(2), late, early))).toBe(7 * 60 + 4);
  expect(usualTime(daysOf(missed(1)))).toBeNull();
});

test('a month starts on its weekday, with Monday first', () => {
  const cells = monthCells(2026, 11);
  // 1 December 2026 is a Tuesday
  expect(cells.slice(0, 3)).toEqual([null, '2026-12-01', '2026-12-02']);
  expect(cells.at(-1)).toBe('2026-12-31');
});

describe('the streak for a widget', () => {
  const open = morning(3, ['7:00 rang', '7:01 snoozed']);

  test('says which day it was last counted', () => {
    expect(widgetStreak(daysOf(up(1), up(2)))).toEqual({
      current: 2,
      longest: 2,
      day: '2026-12-02',
      dayUp: true,
    });
  });

  test('leaves out a morning that is not over', () => {
    expect(widgetStreak(daysOf(up(1), open))).toMatchObject({ day: '2026-12-01' });
  });

  test('is empty without mornings', () => {
    expect(widgetStreak(daysOf())).toEqual({ current: 0, longest: 0, day: null, dayUp: false });
  });
});

test('a date key gives back what it was made of', () => {
  expect(fromDateKey(dateKey(2026, 11, 1))).toEqual([2026, 11, 1]);
});
