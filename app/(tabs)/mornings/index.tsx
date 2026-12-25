import { useMemo } from 'react';
import { ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { MonthCalendar } from '@/components/MonthCalendar';
import { OutOfBedRows } from '@/components/OutOfBedRows';
import { AlarmStatRows, ChallengeStatRows, OverallRows } from '@/components/StatRows';
import { useColorScheme } from '@/components/useColorScheme';
import { useNow } from '@/components/useNow';
import Colors from '@/constants/Colors';
import { displayText, Fonts } from '@/constants/Fonts';
import { belowTopEdge, isWideWindow } from '@/constants/Layout';
import {
  comparisons,
  outOfBed,
  overall,
  perAlarm,
  perChallenge,
  sentences,
  timeToGetUp,
} from '@/lib/mornings/details';
import { streaks, toDays, usualTime } from '@/lib/mornings/stats';
import { useAlarmsStore, useMorningsStore } from '@/lib/stores';
import { count, describeDuration, formatTime } from '@/lib/utils/time';

const PAGE_MARGIN = 24;

interface Heading {
  intro?: string;
  headline: string;
  texts: string[];
}

function headingFor(getUp: number | null, found: string[], hasMornings: boolean): Heading {
  if (getUp !== null) {
    return {
      intro: 'You usually get up in',
      headline: describeDuration(getUp),
      texts:
        found.length > 0
          ? found
          : ['In a few weeks, you’ll see here what gets you up faster and what doesn’t.'],
    };
  }
  return hasMornings
    ? { headline: 'A fresh start', texts: ['Your next run begins with the next alarm.'] }
    : {
        headline: 'No mornings yet',
        texts: ['After your next alarm, a small clock here shows when you got up.'],
      };
}

export default function MorningsScreen() {
  const colors = Colors[useColorScheme()];
  const insets = useSafeAreaInsets();
  const window = useWindowDimensions();
  const now = useNow();

  const mornings = useMorningsStore((state) => state.mornings);
  const alarms = useAlarmsStore((state) => state.alarms);
  const days = useMemo(() => toDays(mornings), [mornings]);
  const { current, longest } = useMemo(() => streaks(days), [days]);
  const usual = useMemo(() => usualTime(days), [days]);
  const compared = useMemo(() => comparisons(mornings), [mornings]);
  const alarmStats = useMemo(() => perAlarm(mornings, alarms), [mornings, alarms]);
  const challengeStats = useMemo(() => perChallenge(mornings), [mornings]);
  const bed = useMemo(() => outOfBed(mornings), [mornings]);
  const total = useMemo(() => overall(mornings), [mornings]);

  const hasMornings = mornings.some(({ outcome }) => outcome !== 'open');
  const { intro, headline, texts } = headingFor(
    timeToGetUp(mornings),
    sentences(compared),
    hasMornings
  );

  const isWide = isWideWindow(window);
  const width = (window.width - insets.right) / (isWide ? 2 : 1) - 2 * PAGE_MARGIN;
  const column = [styles.column, { width: width + 2 * PAGE_MARGIN }];

  const heading = (
    <>
      <View accessible accessibilityRole="header">
        {intro && (
          <Text style={[styles.intro, { color: colors.text }]} maxFontSizeMultiplier={1.6}>
            {intro}
          </Text>
        )}
        <Text style={[styles.headline, { color: colors.text }]} maxFontSizeMultiplier={1.2}>
          {headline}
        </Text>
      </View>
      {texts.map((text) => (
        <Text key={text} style={[styles.text, { color: colors.text }]}>
          {text}
        </Text>
      ))}
    </>
  );
  const calendar = <MonthCalendar days={days} today={now} width={width} />;
  const facts = usual !== null && (
    <View style={styles.facts}>
      <Fact label="Usually up at" value={formatTime(Math.floor(usual / 60), usual % 60)} />
      <Fact label="Without giving in" value={count(current, 'morning')} />
      <Fact label="Longest run" value={count(longest, 'morning')} />
    </View>
  );
  const alarmRows = <AlarmStatRows stats={alarmStats} />;
  const challengeRows = <ChallengeStatRows stats={challengeStats} />;
  const overallRows = hasMornings && <OverallRows overall={total} weekdays={compared.weekdays} />;
  const bedRows = hasMornings && <OutOfBedRows stats={bed} />;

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
      {isWide ? (
        <>
          <View style={column}>
            {heading}
            {facts}
            {alarmRows}
            {overallRows}
          </View>
          <View style={column}>
            {calendar}
            {challengeRows}
            {bedRows}
          </View>
        </>
      ) : (
        <View style={column}>
          {heading}
          <View style={styles.below}>{calendar}</View>
          {facts}
          {alarmRows}
          {challengeRows}
          {bedRows}
          {overallRows}
        </View>
      )}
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
  column: {
    paddingHorizontal: PAGE_MARGIN,
  },
  below: {
    marginTop: 14,
  },
  intro: {
    fontFamily: Fonts.semibold,
    fontSize: 17,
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
