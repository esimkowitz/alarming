import { useRouter } from 'expo-router';
import { useCallback, useMemo } from 'react';
import { FlatList, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, { FadeIn, FadeOut, LayoutAnimationConfig } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AddButton } from '@/components/AddButton';
import { AlarmBand } from '@/components/AlarmBand';
import { CLOCK_EMPTY, ClockFace } from '@/components/ClockFace';
import { useColorScheme } from '@/components/useColorScheme';
import { useNow } from '@/components/useNow';
import Colors from '@/constants/Colors';
import { displayText, Fonts } from '@/constants/Fonts';
import { belowTopEdge } from '@/constants/Layout';
import { useAlarmsStore } from '@/lib/stores/alarms';
import type { Alarm } from '@/lib/types';
import { describeWait, nextAlarm } from '@/lib/utils/nextAlarm';

export default function AlarmsScreen() {
  const router = useRouter();
  const colors = Colors[useColorScheme()];
  const insets = useSafeAreaInsets();
  const now = useNow();

  const alarms = useAlarmsStore((state) => state.alarms);
  const toggleAlarm = useAlarmsStore((state) => state.toggleAlarm);
  const deleteAlarm = useAlarmsStore((state) => state.deleteAlarm);

  const sortedAlarms = useMemo(
    () => [...alarms].sort((a, b) => a.hour * 60 + a.minute - (b.hour * 60 + b.minute)),
    [alarms]
  );
  const openAlarm = useCallback((id: string) => router.push(`/alarm/${id}`), [router]);

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      {alarms.length === 0 ? (
        <NothingSet now={now} />
      ) : (
        <FlatList
          data={sortedAlarms}
          keyExtractor={(alarm) => alarm.id}
          renderItem={({ item }) => (
            <AlarmBand
              alarm={item}
              now={now}
              onToggle={toggleAlarm}
              onPress={openAlarm}
              onDelete={deleteAlarm}
            />
          )}
          ListHeaderComponent={<NextAlarm alarms={alarms} now={now} />}
          contentInsetAdjustmentBehavior="never"
          // Lets the last bell scroll clear of the add button and the tab bar
          contentContainerStyle={{ paddingBottom: insets.bottom + 90 }}
        />
      )}
      <AddButton onPress={() => router.push('/alarm/new')} />
    </View>
  );
}

const PAGE_MARGIN = 24;
const HEADER_HEIGHT = 252;
/** Of the width between the margins */
const TEXT_SHARE = 0.56;
const INTRO_LINE_HEIGHT = 22;
const HEADLINE = displayText(44);
/** How far each follows the text size set on the phone */
const INTRO_MAX_SCALE = 1.6;
const HEADLINE_MAX_SCALE = 1.2;

/** Never "4 hours 7" on one line and "min" on the next */
const keepTogether = (text: string) => text.replace(/(\d) /g, '$1\u00a0');

const isNight = (now: Date) => now.getHours() >= 21 || now.getHours() < 6;

function NextAlarm({ alarms, now }: { alarms: Alarm[]; now: Date }) {
  const insets = useSafeAreaInsets();
  const colors = Colors[useColorScheme()];
  const next = nextAlarm(alarms, now);

  // It leans out of the corner of the screen, except where all of it fits next to the text: on an
  // iPhone Duo, which has its status icons in that corner, and on unfolded phones and tablets.
  const window = useWindowDimensions();
  const width = window.width - insets.right;
  const hasSideColumn = insets.right > 0;
  const isWhole = hasSideColumn || width >= 600;

  // On an iPhone Duo the status icons are beside it, and elsewhere above it
  const top = hasSideColumn ? 0 : insets.top;
  const edge = hasSideColumn ? 8 : PAGE_MARGIN;
  const besideText = width - PAGE_MARGIN - TEXT_SHARE * (width - 2 * PAGE_MARGIN) - edge;
  const clockSize = isWhole
    ? Math.min(268, HEADER_HEIGHT + 16 - top, besideText / (1 - 2 * CLOCK_EMPTY.side))
    : 268;
  const clockPosition = isWhole
    ? {
        // As much space above its bells as below its feet
        top: (top + HEADER_HEIGHT - clockSize) / 2,
        right: insets.right + edge - clockSize * CLOCK_EMPTY.side,
      }
    : { top: insets.top - 28, right: -74 };

  // Room for one line of intro and two of headline, however many there are now
  const textHeight =
    INTRO_LINE_HEIGHT * Math.min(window.fontScale, INTRO_MAX_SCALE) +
    styles.headline.marginTop +
    2 * HEADLINE.lineHeight * Math.min(window.fontScale, HEADLINE_MAX_SCALE);
  const paddingTop = belowTopEdge(insets.top);
  const minHeight = Math.max(HEADER_HEIGHT, paddingTop + textHeight + styles.header.paddingBottom);

  return (
    <View style={[styles.header, { minHeight, paddingTop, paddingRight: insets.right + 24 }]}>
      <View style={[styles.headerClock, clockPosition]}>
        <ClockFace
          mood={next && !isNight(now) ? 'awake' : 'asleep'}
          hour={next?.alarm.hour ?? now.getHours()}
          minute={next?.alarm.minute ?? now.getMinutes()}
          size={clockSize}
        />
      </View>
      {/* Not when the app opens, only when another alarm is next or none is left */}
      <LayoutAnimationConfig skipEntering>
        <Animated.View
          key={next?.alarm.id ?? 'none'}
          entering={FadeIn.duration(250).delay(150)}
          exiting={FadeOut.duration(150)}
          accessible
          accessibilityRole="header"
          style={styles.headerText}
        >
          {/* Shrinks rather than wraps further, or the alarms would move down under a finger */}
          <Text
            style={[styles.intro, { color: colors.text }]}
            maxFontSizeMultiplier={INTRO_MAX_SCALE}
            numberOfLines={1}
            adjustsFontSizeToFit
          >
            {next ? 'Next alarm in' : 'Every alarm is off'}
          </Text>
          <Text
            style={[styles.headline, { color: colors.text }]}
            maxFontSizeMultiplier={HEADLINE_MAX_SCALE}
            numberOfLines={2}
            adjustsFontSizeToFit
          >
            {next ? keepTogether(describeWait(next.at.getTime() - now.getTime())) : 'Sleep in'}
          </Text>
        </Animated.View>
      </LayoutAnimationConfig>
    </View>
  );
}

function NothingSet({ now }: { now: Date }) {
  const insets = useSafeAreaInsets();
  const colors = Colors[useColorScheme()];
  const width = useWindowDimensions().width - insets.right;
  const size = Math.min(width * 1.13, 520);

  return (
    <View
      style={[
        styles.nothingSet,
        { paddingTop: belowTopEdge(insets.top), paddingRight: insets.right + 24 },
      ]}
    >
      <Text accessibilityRole="header" style={[styles.headline, { color: colors.text }]}>
        Nothing set
      </Text>
      <Text style={[styles.invitation, { color: colors.text }]}>
        Sleep as long as you like, or add an alarm.
      </Text>
      <View style={{ width: size, marginLeft: (width - size) / 2 - 24, marginTop: 24 }}>
        <ClockFace mood="asleep" hour={now.getHours()} minute={now.getMinutes()} size={size} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    overflow: 'hidden',
  },
  header: {
    paddingLeft: 24,
    paddingBottom: 20,
  },
  headerClock: {
    position: 'absolute',
  },
  headerText: {
    width: `${TEXT_SHARE * 100}%`,
  },
  intro: {
    fontFamily: Fonts.semibold,
    fontSize: 17,
    lineHeight: INTRO_LINE_HEIGHT,
  },
  headline: {
    ...HEADLINE,
    marginTop: 2,
  },
  nothingSet: {
    flex: 1,
    paddingLeft: 24,
  },
  invitation: {
    fontFamily: Fonts.regular,
    fontSize: 20,
    lineHeight: 27,
    marginTop: 12,
  },
});
