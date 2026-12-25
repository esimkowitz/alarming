import type { SharedValue } from 'react-native-reanimated';

import { useSnoozesStore } from '@/lib/stores/snoozes';
import type { Alarm } from '@/lib/types';
import { describeWait, nextAlarm } from '@/lib/utils/nextAlarm';
import { CollapsingHeader, type HeaderSizes, useHeaderSizes } from './CollapsingHeader';
import type { ClockAntics } from './useClockAntics';

/** Never "4 hours 7" on one line and "min" on the next */
const keepTogether = (text: string) => text.replace(/(\d) /g, '$1\u00a0');

const isNight = (now: Date) => now.getHours() >= 21 || now.getHours() < 6;

/** Awake while an alarm is coming, except at night */
export const isClockAwake = (
  alarms: Alarm[],
  now: Date,
  snoozes: { alarmId: string; until: number }[]
) => nextAlarm(alarms, now, snoozes) !== null && !isNight(now);

/** The lines of the large headline, which move onto one as it collapses */
function headlineParts(wait: string | null): string[] {
  if (wait === null) return ['Sleep in'];
  if (wait === 'less than a minute') return ['less than', 'a minute'];
  return keepTogether(wait).split(' ');
}

/** The sizes of the header over the alarms */
export const useNextAlarmHeader = () => useHeaderSizes({ isHome: true, hasIntro: true });

interface NextAlarmHeaderProps {
  sizes: HeaderSizes;
  alarms: Alarm[];
  now: Date;
  scrollY: SharedValue<number>;
  antics: ClockAntics;
}

/** How long until the next alarm, over the alarms */
export function NextAlarmHeader({ alarms, now, ...header }: NextAlarmHeaderProps) {
  const snoozes = useSnoozesStore((state) => state.snoozes);
  const next = nextAlarm(alarms, now, snoozes);

  return (
    <CollapsingHeader
      {...header}
      intro={next ? 'Next alarm in' : 'Every alarm is off'}
      title={headlineParts(next ? describeWait(next.at.getTime() - now.getTime()) : null)}
      changeKey={next?.alarm.id ?? 'none'}
      mood={next && !isNight(now) ? 'awake' : 'asleep'}
      hour={(next?.at ?? now).getHours()}
      minute={(next?.at ?? now).getMinutes()}
    />
  );
}
