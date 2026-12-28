/**
 * The small clocks of the calendar in Mornings, one for each day. The website draws them too, so nothing here
 * may import React or `@/`.
 */
import type { Shape } from './drawing';

export type DayMark =
  /** Minutes after midnight */
  | { kind: 'up'; at: number }
  | { kind: 'gaveIn' }
  | { kind: 'noAlarm' }
  /** Still to come, or before the first alarm */
  | { kind: 'blank' };

/** What differs in dark mode. The app's `Colors` has these names. */
export interface DayColors {
  unfilled: string;
  bandOff: { background: string; text: string };
}

export const DAY_VIEW_BOX = '-21 -21 42 42';

export function dayClock(mark: DayMark, { unfilled, bandOff }: DayColors): Shape[] {
  switch (mark.kind) {
    case 'up':
      return [
        ['circle', { r: 17, fill: '#FFD36B', stroke: '#EE4438', strokeWidth: 5 }],
        [
          'g',
          { stroke: '#2E1D26', strokeWidth: 3, strokeLinecap: 'round' },
          [
            ['path', { d: 'M0 0V-7', transform: `rotate(${(mark.at / 2) % 360})` }],
            ['path', { d: 'M0 0V-11', transform: `rotate(${(mark.at % 60) * 6})` }],
          ],
        ],
      ];
    // Asleep, like the big clock at night
    case 'gaveIn':
      return [
        ['circle', { r: 17, fill: bandOff.background, stroke: unfilled, strokeWidth: 5 }],
        [
          'path',
          {
            d: 'M-9.5-1.5Q-6 2-2.5-1.5M9.5-1.5Q6 2 2.5-1.5M-2 7H2',
            fill: 'none',
            stroke: bandOff.text,
            strokeWidth: 2.4,
            strokeLinecap: 'round',
          },
        ],
      ];
    case 'noAlarm':
      return [['circle', { r: 17, fill: 'none', stroke: unfilled, strokeWidth: 2.5 }]];
    case 'blank':
      return [['circle', { r: 3, fill: unfilled }]];
  }
}
