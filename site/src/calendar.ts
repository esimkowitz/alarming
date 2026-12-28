/** A month from the app's Mornings page, for the home page. */
import { DAY_VIEW_BOX, dayClock, type DayMark } from '../../lib/clock/day';
import { monthCells } from '../../lib/mornings/stats';
import { toSvg } from './drawing';

/** From these, so that the page has them in dark mode too: see home.css */
const COLORS = {
  unfilled: 'var(--day-empty)',
  bandOff: { background: 'var(--day-asleep)', text: 'var(--day-asleep-text)' },
};

const up = (hour: number, minute: number): DayMark => ({ kind: 'up', at: hour * 60 + minute });
const gaveIn: DayMark = { kind: 'gaveIn' };
const noAlarm: DayMark = { kind: 'noAlarm' };

/** December 2026. A test compares it with the streak beside it. */
export const DAYS: DayMark[] = [
  ...[up(7, 4), up(7, 11), up(7, 6), up(7, 3), up(8, 32)],
  ...[noAlarm, up(7, 8), up(7, 3), up(7, 5), up(7, 17), up(7, 2), up(8, 50)],
  ...[up(8, 44), up(7, 6), up(7, 1), gaveIn, up(7, 2), up(7, 3), up(8, 38)],
  ...[noAlarm, up(7, 2), up(7, 1), up(7, 5), up(7, 0), up(9, 5), up(8, 41)],
  ...Array.from({ length: 5 }, (): DayMark => ({ kind: 'blank' })),
];

export function calendarHtml(): string {
  // The app says how many places are empty before the first day
  const firstColumn = monthCells(2026, 11).findIndex((day) => day !== null) + 1;
  const days = DAYS.map((mark, index) => {
    const place = index === 0 ? ` style="grid-column-start: ${firstColumn}"` : '';
    const clock = `<svg viewBox="${DAY_VIEW_BOX}">${toSvg(dayClock(mark, COLORS))}</svg>`;
    return `<span${place}>${clock}${index + 1}</span>`;
  });
  return [
    '<div class="calendar" role="img" aria-label="A month in Alarming, with a small clock for each',
    ' morning you got up, and a sleeping one for the morning you didn’t">',
    `<b>December</b>${days.join('')}</div>`,
  ].join('');
}
