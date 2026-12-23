const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const FULL_DAY_NAMES = [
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

export function formatRepeatDays(repeatDays: number[], hour: number, minute: number): string {
  if (repeatDays.length === 0) {
    return getNextOccurrenceText(hour, minute);
  }

  const sorted = [...repeatDays].sort((a, b) => a - b);

  if (sorted.length === 7) {
    return 'Every day';
  }

  if (arraysEqual(sorted, [1, 2, 3, 4, 5])) {
    return 'Weekdays';
  }

  if (arraysEqual(sorted, [0, 6])) {
    return 'Weekends';
  }

  return sorted.map((d) => DAY_NAMES[d]).join(', ');
}

function getNextOccurrenceText(hour: number, minute: number): string {
  const now = new Date();
  const today = new Date();
  today.setHours(hour, minute, 0, 0);

  if (today > now) {
    return 'Today';
  }

  const tomorrow = new Date(now);
  tomorrow.setDate(tomorrow.getDate() + 1);
  tomorrow.setHours(hour, minute, 0, 0);

  const nextDayOfWeek = tomorrow.getDay();

  if (isSameDay(tomorrow, addDays(now, 1))) {
    return 'Tomorrow';
  }

  return FULL_DAY_NAMES[nextDayOfWeek];
}

function arraysEqual(a: number[], b: number[]): boolean {
  if (a.length !== b.length) return false;
  return a.every((val, i) => val === b[i]);
}

function isSameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

function addDays(date: Date, days: number): Date {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
}
