import Svg from 'react-native-svg';

import Colors from '@/constants/Colors';
import { DAY_VIEW_BOX, dayClock, type DayMark } from '@/lib/clock/day';
import { draw } from './ClockFace';
import { useColorScheme } from './useColorScheme';

/** One day of the calendar. Decoration: the calendar says the same in words. */
export function DayClock({ mark, size }: { mark: DayMark; size: number }) {
  return (
    <Svg width={size} height={size} viewBox={DAY_VIEW_BOX}>
      {draw(dayClock(mark, Colors[useColorScheme()]))}
    </Svg>
  );
}
