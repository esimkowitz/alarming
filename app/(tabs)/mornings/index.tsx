import { useMemo } from 'react';
import { ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { MonthCalendar } from '@/components/MonthCalendar';
import { useColorScheme } from '@/components/useColorScheme';
import { useNow } from '@/components/useNow';
import Colors from '@/constants/Colors';
import { displayText, Fonts } from '@/constants/Fonts';
import { belowTopEdge, isWideWindow } from '@/constants/Layout';
import { streaks, toDays, usualTime } from '@/lib/mornings/stats';
import { useMorningsStore } from '@/lib/stores';
import { count, formatTime } from '@/lib/utils/time';

const PAGE_MARGIN = 24;

function headlineFor(current: number, longest: number): { headline: string; text: string } {
  if (current > 0) {
    return {
      headline: `${count(current, 'morning')} without giving in`,
      text: 'Days with no alarm don’t count against you.',
    };
  }
  return longest > 0
    ? { headline: 'A fresh start', text: 'Your next run begins with the next alarm.' }
    : {
        headline: 'No mornings yet',
        text: 'After your next alarm, a small clock here shows when you got up.',
      };
}

export default function MorningsScreen() {
  const colors = Colors[useColorScheme()];
  const insets = useSafeAreaInsets();
  const window = useWindowDimensions();
  const now = useNow();

  const mornings = useMorningsStore((state) => state.mornings);
  const days = useMemo(() => toDays(mornings), [mornings]);
  const { current, longest } = useMemo(() => streaks(days), [days]);
  const usual = useMemo(() => usualTime(days), [days]);
  const { headline, text } = headlineFor(current, longest);

  const isWide = isWideWindow(window);
  const width = (window.width - insets.right) / (isWide ? 2 : 1) - 2 * PAGE_MARGIN;

  const facts = usual !== null && (
    <View style={styles.facts}>
      <Fact label="Usually up at" value={formatTime(Math.floor(usual / 60), usual % 60)} />
      <Fact label="Longest run" value={count(longest, 'morning')} />
    </View>
  );

  return (
    <ScrollView
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={[
        isWide && styles.wide,
        {
          paddingTop: belowTopEdge(insets.top),
          paddingBottom: insets.bottom + 24,
          paddingRight: insets.right,
        },
      ]}
      contentInsetAdjustmentBehavior="never"
    >
      <View style={[styles.half, { width: width + 2 * PAGE_MARGIN }]}>
        <Text
          accessibilityRole="header"
          style={[styles.headline, { color: colors.text }]}
          maxFontSizeMultiplier={1.2}
        >
          {headline}
        </Text>
        <Text style={[styles.text, { color: colors.text }]}>{text}</Text>
        {isWide && facts}
      </View>
      <View style={[styles.half, !isWide && styles.below, { width: width + 2 * PAGE_MARGIN }]}>
        <MonthCalendar days={days} today={now} width={width} />
        {!isWide && facts}
      </View>
    </ScrollView>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  const colors = Colors[useColorScheme()];
  return (
    <View accessible>
      <Text style={[styles.factLabel, { color: colors.text }]}>{label}</Text>
      <Text style={[styles.factValue, { color: colors.text }]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wide: {
    flexDirection: 'row',
  },
  half: {
    paddingHorizontal: PAGE_MARGIN,
  },
  below: {
    marginTop: 14,
  },
  headline: {
    ...displayText(44),
  },
  text: {
    fontFamily: Fonts.regular,
    fontSize: 17,
    lineHeight: 23,
    marginTop: 10,
  },
  facts: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    columnGap: 28,
    rowGap: 12,
    marginTop: 20,
  },
  factLabel: {
    fontFamily: Fonts.regular,
    fontSize: 17,
  },
  factValue: {
    fontFamily: Fonts.bold,
    fontSize: 20,
    lineHeight: 27,
  },
});
