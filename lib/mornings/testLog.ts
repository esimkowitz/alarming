import type { WakeLogRow } from '../db/schema';

type Extra = Partial<Pick<WakeLogRow, 'challenge' | 'fallback' | 'mistakes'>>;
/** '7:04 up', or '7:04:30 up' */
type Event = string | [string, Extra];

/** For tests: the log of one morning. Dates count from December 2026, and can go past its end. */
export function morning(
  date: number,
  events: Event[],
  { utcOffsetMinutes = 0, alarmId = 'a' as string | null } = {}
): WakeLogRow[] {
  const morningId = `${date}-${alarmId}-${events[0]}`;

  return events.map((event, index) => {
    const [text, extra] = typeof event === 'string' ? [event, {}] : event;
    const [time, kind] = text.split(' ');
    const [hour, minute, second = 0] = time.split(':').map(Number);
    return {
      id: `${morningId}-${index}`,
      morningId,
      alarmId,
      alarmLabel: 'Work',
      kind: kind as WakeLogRow['kind'],
      at: Date.UTC(2026, 11, date, hour, minute, second) - utcOffsetMinutes * 60_000,
      utcOffsetMinutes,
      challenge: null,
      fallback: null,
      mistakes: null,
      forgetAt: null,
      ...extra,
    };
  });
}
