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
