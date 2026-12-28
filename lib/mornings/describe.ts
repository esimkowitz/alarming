import type { Alarm } from '../types';
import { formatTime } from '../utils/time';
import type { AlarmStats, ChallengeStats } from './details';

const times = (value: number) => (value === 1 ? 'once' : `${value} times`);
const roundToTenth = (value: number) => Math.round(value * 10) / 10;

function describeTrend(trend: AlarmStats<unknown>['snoozeTrend']): string {
  const change = trend ? roundToTenth(trend.now - trend.before) : 0;
  if (change === 0) return '';
  return change < 0 ? ', lately less' : ', lately more';
}

function describeSnoozes(snoozes: number): string {
  if (snoozes === 0) return 'Never snoozed';
  const rounded = roundToTenth(snoozes);
  return rounded === 0 ? 'Almost never snoozed' : `Snoozed ${times(rounded)} a morning`;
}

/** An alarm that nobody named goes by its time alone. */
export const alarmTitle = ({ label, hour, minute }: Pick<Alarm, 'label' | 'hour' | 'minute'>) =>
  [label.trim(), formatTime(hour, minute)].filter(Boolean).join(', ');

/** What to say about an alarm, besides its time to get up. */
export const describeAlarm = ({
  used,
  snoozes,
  snoozeTrend,
}: Pick<AlarmStats<unknown>, 'used' | 'snoozes' | 'snoozeTrend'>) =>
  `Used ${times(used)}. ${describeSnoozes(snoozes)}${describeTrend(snoozeTrend)}.`;

function describeMistakes(mistakes: number): string {
  if (mistakes === 0) return 'No mistakes.';
  const rounded = roundToTenth(mistakes);
  if (rounded === 0) return 'Almost no mistakes.';
  return `${rounded} ${rounded === 1 ? 'mistake' : 'mistakes'} on average.`;
}

/** What to say about a challenge, besides the time it takes. */
export function describeChallenge({ count, mistakes, checks, fallbacks }: ChallengeStats): string {
  return [
    `Came up ${times(count)}.`,
    mistakes !== null && describeMistakes(mistakes),
    checks.of > 0 &&
      (checks.missed > 0
        ? `Missed ${checks.missed} of ${checks.of} wake-up checks.`
        : 'Missed no wake-up checks.'),
    fallbacks > 0 && `Replaced by sums ${times(fallbacks)}.`,
  ]
    .filter(Boolean)
    .join(' ');
}
