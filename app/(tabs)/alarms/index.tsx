import { useRouter } from 'expo-router';
import { useCallback, useMemo } from 'react';
import { FlatList, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, { FadeIn, FadeOut, LayoutAnimationConfig } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AddButton } from '@/components/AddButton';
import { AlarmBand } from '@/components/AlarmBand';
import { ClockFace } from '@/components/ClockFace';
import { useColorScheme } from '@/components/useColorScheme';
import { useNow } from '@/components/useNow';
import Colors from '@/constants/Colors';
import { displayText, Fonts } from '@/constants/Fonts';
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

const isNight = (now: Date) => now.getHours() >= 21 || now.getHours() < 6;

function NextAlarm({ alarms, now }: { alarms: Alarm[]; now: Date }) {
  const insets = useSafeAreaInsets();
  const colors = Colors[useColorScheme()];
  const next = nextAlarm(alarms, now);

  return (
    <View style={[styles.header, { paddingTop: insets.top + 12, paddingRight: insets.right + 24 }]}>
      <View style={[styles.headerClock, { top: insets.top - 28, right: insets.right - 74 }]}>
        <ClockFace
          mood={next && !isNight(now) ? 'awake' : 'asleep'}
          hour={next?.alarm.hour ?? now.getHours()}
          minute={next?.alarm.minute ?? now.getMinutes()}
          size={268}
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
          <Text style={[styles.intro, { color: colors.text }]} maxFontSizeMultiplier={1.6}>
            {next ? 'Next alarm in' : 'Every alarm is off'}
          </Text>
          <Text style={[styles.headline, { color: colors.text }]} maxFontSizeMultiplier={1.2}>
            {next ? describeWait(next.at.getTime() - now.getTime()) : 'Sleep in'}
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
      style={[styles.nothingSet, { paddingTop: insets.top + 12, paddingRight: insets.right + 24 }]}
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
    minHeight: 252,
    paddingLeft: 24,
    paddingBottom: 20,
  },
  headerClock: {
    position: 'absolute',
  },
  headerText: {
    width: '56%',
  },
  intro: {
    fontFamily: Fonts.semibold,
    fontSize: 17,
  },
  headline: {
    ...displayText(44),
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
