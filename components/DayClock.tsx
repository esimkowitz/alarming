import Svg, { Circle, G, Path } from 'react-native-svg';

import Colors, { Brand } from '@/constants/Colors';
import { useColorScheme } from './useColorScheme';

export type DayMark =
  /** Minutes after midnight */
  | { kind: 'up'; at: number }
  | { kind: 'gaveIn' }
  | { kind: 'noAlarm' }
  /** Still to come, or before the first alarm */
  | { kind: 'blank' };

/** One day of the calendar. Decoration: the calendar says the same in words. */
export function DayClock({ mark, size }: { mark: DayMark; size: number }) {
  const colors = Colors[useColorScheme()];

  return (
    <Svg width={size} height={size} viewBox="-21 -21 42 42">
      {mark.kind === 'up' && (
        <>
          <Circle r={17} fill="#FFD36B" stroke={Brand.red} strokeWidth={5} />
          <G stroke={Brand.ink} strokeWidth={3} strokeLinecap="round">
            <Path d="M0 0V-7" transform={`rotate(${(mark.at / 2) % 360})`} />
            <Path d="M0 0V-11" transform={`rotate(${(mark.at % 60) * 6})`} />
          </G>
        </>
      )}
      {/* Asleep, like the big clock at night */}
      {mark.kind === 'gaveIn' && (
        <>
          <Circle
            r={17}
            fill={colors.bandOff.background}
            stroke={colors.unfilled}
            strokeWidth={5}
          />
          <Path
            d="M-9.5-1.5Q-6 2-2.5-1.5M9.5-1.5Q6 2 2.5-1.5M-2 7H2"
            fill="none"
            stroke={colors.bandOff.text}
            strokeWidth={2.4}
            strokeLinecap="round"
          />
        </>
      )}
      {mark.kind === 'noAlarm' && (
        <Circle r={17} fill="none" stroke={colors.unfilled} strokeWidth={2.5} />
      )}
      {mark.kind === 'blank' && <Circle r={3} fill={colors.unfilled} />}
    </Svg>
  );
}
