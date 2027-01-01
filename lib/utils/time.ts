export const MINUTE_MS = 60_000;
export const DAY_MS = 24 * 60 * MINUTE_MS;

/** Counted from Sunday, as `Date` does */
export const WEEKDAYS = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];

/** "1 minute", "3 minutes" */
export const count = (value: number, unit: string) => `${value} ${unit}${value === 1 ? '' : 's'}`;

/** "45 sec", "1 min 12 sec", "4 min" or "2 hours 20 min": only as exact as it matters. */
export function describeDuration(ms: number): string {
  const seconds = Math.round(ms / 1000);
  if (seconds < 60) return `${seconds} sec`;
  if (seconds < 120)
    return ['1 min', seconds > 60 && `${seconds - 60} sec`].filter(Boolean).join(' ');

  const minutes = Math.round(ms / MINUTE_MS);
  if (minutes < 60) return `${minutes} min`;
  const rest = minutes % 60;
  return [count(Math.floor(minutes / 60), 'hour'), rest > 0 && `${rest} min`]
    .filter(Boolean)
    .join(' ');
}

/** "4:05" */
export const formatSeconds = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;

export function formatTime(hour: number, minute: number): string {
  const date = new Date();
  date.setHours(hour, minute, 0, 0);

  return date.toLocaleTimeString(undefined, {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
}

/** The same as `formatTime`, in two parts so that they can be styled differently. */
export function splitTime(hour: number, minute: number): { time: string; period: string } {
  const [time, period = ''] = formatTime(hour, minute).split(/\s/);
  return { time, period };
}
