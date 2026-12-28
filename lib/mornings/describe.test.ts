import { formatTime } from '../utils/time';
import { alarmTitle, describeAlarm, describeChallenge } from './describe';
import type { ChallengeStats } from './details';

describe('an alarm', () => {
  const at = formatTime(10, 30);

  test.each([
    ['Vacation', `Vacation, ${at}`],
    ['', at],
    ['  ', at],
  ])('named %j is titled with its name and time', (label, title) => {
    expect(alarmTitle({ label, hour: 10, minute: 30 })).toBe(title);
  });

  test.each([
    [1, 0, null, 'Used once. Never snoozed.'],
    [12, 0.84, null, 'Used 12 times. Snoozed 0.8 times a morning.'],
    [12, 1, null, 'Used 12 times. Snoozed once a morning.'],
    [40, 0.02, null, 'Used 40 times. Almost never snoozed.'],
    [40, 1.5, { before: 2, now: 1 }, 'Used 40 times. Snoozed 1.5 times a morning, lately less.'],
    [40, 1.5, { before: 1, now: 2 }, 'Used 40 times. Snoozed 1.5 times a morning, lately more.'],
    [40, 1, { before: 1, now: 1.04 }, 'Used 40 times. Snoozed once a morning.'],
  ])('used %i times, snoozed %f times', (used, snoozes, snoozeTrend, text) => {
    expect(describeAlarm({ used, snoozes, snoozeTrend })).toBe(text);
  });
});

describe('a challenge', () => {
  const stats: ChallengeStats = {
    type: 'math',
    level: 'easy',
    count: 12,
    time: 38_000,
    mistakes: null,
    checks: { missed: 0, of: 0 },
    fallbacks: 0,
    codeIsOftenMissing: false,
  };

  test.each<[string, Partial<ChallengeStats>, string]>([
    ['only how often', {}, 'Came up 12 times.'],
    ['no mistakes', { mistakes: 0 }, 'Came up 12 times. No mistakes.'],
    ['hardly any mistakes', { mistakes: 0.02 }, 'Came up 12 times. Almost no mistakes.'],
    ['some mistakes', { mistakes: 1.46 }, 'Came up 12 times. 1.5 mistakes on average.'],
    ['one mistake', { mistakes: 1 }, 'Came up 12 times. 1 mistake on average.'],
    [
      'the wake-up check',
      { checks: { missed: 1, of: 5 } },
      'Came up 12 times. Missed 1 of 5 wake-up checks.',
    ],
    [
      'every check answered',
      { checks: { missed: 0, of: 5 } },
      'Came up 12 times. Missed no wake-up checks.',
    ],
    ['fallbacks', { fallbacks: 2 }, 'Came up 12 times. Replaced by sums 2 times.'],
    ['only once', { count: 1, fallbacks: 1 }, 'Came up once. Replaced by sums once.'],
  ])('%s', (_name, changes, text) => {
    expect(describeChallenge({ ...stats, ...changes })).toBe(text);
  });
});
