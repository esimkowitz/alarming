import { useMemo } from 'react';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  CollapsingHeader,
  HeaderSpace,
  useHeaderScroll,
  useHeaderSizes,
} from '@/components/CollapsingHeader';
import { MonthCalendar } from '@/components/MonthCalendar';
import { OutOfBedRows } from '@/components/OutOfBedRows';
import { AlarmStatRows, ChallengeStatRows, OverallRows } from '@/components/StatRows';
import { useClockAntics } from '@/components/useClockAntics';
import { useColorScheme } from '@/components/useColorScheme';
import { useNow } from '@/components/useNow';
import Colors from '@/constants/Colors';
import { Fonts } from '@/constants/Fonts';
import { isWideWindow } from '@/constants/Layout';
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

/** "1 hour" and "5 min" on two lines, and words with the last one on its own */
function titleParts(headline: string): string[] {
  const together = headline.replace(/(\d) /g, '$1\u00a0');
  if (together !== headline) return together.split(' ');
  const last = headline.lastIndexOf(' ');
  return [headline.slice(0, last), headline.slice(last + 1)];
}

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

  const sizes = useHeaderSizes({ hasIntro: intro !== undefined });
  const { scrollY, onScroll } = useHeaderScroll();
  const antics = useClockAntics(true);

  const isWide = isWideWindow(window);
  const width = (window.width - insets.right) / (isWide ? 2 : 1) - 2 * PAGE_MARGIN;
  const column = [styles.column, { width: width + 2 * PAGE_MARGIN }];

  const heading = texts.map((text) => (
    <Text key={text} style={[styles.text, { color: colors.text }]}>
      {text}
    </Text>
  ));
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
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <CollapsingHeader
        sizes={sizes}
        scrollY={scrollY}
        antics={antics}
        intro={intro}
        title={titleParts(headline)}
        accessory="shades"
        hour={now.getHours()}
        minute={now.getMinutes()}
      />
      <Animated.ScrollView
        onScroll={onScroll}
        scrollEventThrottle={16}
        snapToOffsets={[0, sizes.distance]}
        snapToEnd={false}
        contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}
        contentInsetAdjustmentBehavior="never"
      >
        <HeaderSpace sizes={sizes} onPoke={antics.poke} />
        <View style={[{ paddingRight: insets.right }, isWide && styles.wide]}>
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
        </View>
      </Animated.ScrollView>
    </View>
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
  screen: {
    flex: 1,
  },
  wide: {
    flexDirection: 'row',
  },
  column: {
    paddingHorizontal: PAGE_MARGIN,
  },
  below: {
    marginTop: 14,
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
