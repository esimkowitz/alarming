import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import Colors from '@/constants/Colors';
import { Fonts } from '@/constants/Fonts';
import type { DayMark } from '@/lib/clock/day';
import { dateKey, fromDateKey, monthCells, type DateKey, type Day } from '@/lib/mornings/stats';
import { formatTime } from '@/lib/utils/time';
import { DayClock } from './DayClock';
import { useColorScheme } from './useColorScheme';

interface MonthCalendarProps {
  days: Map<DateKey, Day>;
  today: Date;
  width: number;
}

function markFor(key: DateKey, day: Day | undefined, first: DateKey, today: DateKey): DayMark {
  if (day?.outcome === 'gaveIn') return { kind: 'gaveIn' };
  if (day?.upAt != null) return { kind: 'up', at: day.upAt };
  return { kind: key > first && key < today ? 'noAlarm' : 'blank' };
}

function describe(mark: DayMark): string {
  switch (mark.kind) {
    case 'up':
      return `Up at ${formatTime(Math.floor(mark.at / 60), mark.at % 60)}`;
    case 'gaveIn':
      return 'Didn’t get up';
    case 'noAlarm':
      return 'No alarm';
    case 'blank':
      return 'Nothing yet';
  }
}

/** One month, with a small clock for each day that shows when its alarm got you up. */
export function MonthCalendar({ days, today, width }: MonthCalendarProps) {
  const colors = Colors[useColorScheme()];
  const [monthsBack, setMonthsBack] = useState(0);

  const month = new Date(today.getFullYear(), today.getMonth() - monthsBack, 1);
  const todayKey = dateKey(today.getFullYear(), today.getMonth(), today.getDate());
  const firstKey = [...days.keys()].reduce((a, b) => (a < b ? a : b), todayKey);
  const hasEarlier = firstKey < dateKey(month.getFullYear(), month.getMonth(), 1);

  const name = month.toLocaleDateString(undefined, {
    month: 'long',
    ...(month.getFullYear() !== today.getFullYear() && { year: 'numeric' }),
  });
  const cellWidth = Math.floor(width / 7);

  return (
    <View style={{ width }}>
      <View style={styles.heading}>
        <Text accessibilityRole="header" style={[styles.month, { color: colors.text }]}>
          {name}
        </Text>
        <MonthButton
          label="Earlier month"
          path="M8 1L2 8l6 7"
          isShown={hasEarlier}
          onPress={() => setMonthsBack(monthsBack + 1)}
        />
        <MonthButton
          label="Later month"
          path="M2 1l6 7-6 7"
          isShown={monthsBack > 0}
          onPress={() => setMonthsBack(monthsBack - 1)}
        />
      </View>
      <View style={styles.days}>
        {monthCells(month.getFullYear(), month.getMonth()).map((key, index) => {
          if (!key) return <View key={index} style={{ width: cellWidth }} />;
          const mark = markFor(key, days.get(key), firstKey, todayKey);
          const [, , date] = fromDateKey(key);
          return (
            <View
              key={key}
              style={[styles.day, { width: cellWidth }]}
              accessible
              accessibilityLabel={`${name} ${date}, ${describe(mark)}`}
            >
              <DayClock mark={mark} size={Math.min(42, cellWidth - 4)} />
              <Text
                style={[styles.date, key === todayKey && styles.today, { color: colors.text }]}
                maxFontSizeMultiplier={1.4}
              >
                {date}
              </Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}

interface MonthButtonProps {
  label: string;
  path: string;
  /** It keeps its place when it is not, so that the other one never moves */
  isShown: boolean;
  onPress: () => void;
}

function MonthButton({ label, path, isShown, onPress }: MonthButtonProps) {
  const colors = Colors[useColorScheme()];
  if (!isShown) return <View style={styles.button} />;

  return (
    <Pressable
      style={({ pressed }) => [styles.button, pressed && styles.pressed]}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
    >
      <Svg width={10} height={16} viewBox="0 0 10 16">
        <Path
          d={path}
          fill="none"
          stroke={colors.text}
          strokeWidth={2.4}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </Svg>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  heading: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
  },
  month: {
    flex: 1,
    fontFamily: Fonts.bold,
    fontSize: 20,
  },
  button: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.6,
  },
  days: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    rowGap: 8,
  },
  day: {
    alignItems: 'center',
  },
  date: {
    fontFamily: Fonts.regular,
    fontSize: 14,
  },
  today: {
    fontFamily: Fonts.bold,
    textDecorationLine: 'underline',
  },
});
