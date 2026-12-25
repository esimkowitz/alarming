import { useRouter } from 'expo-router';
import { useCallback, useMemo } from 'react';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AddButton } from '@/components/AddButton';
import { AlarmList } from '@/components/AlarmList';
import { ClockFace } from '@/components/ClockFace';
import { HeaderSpace, useHeaderScroll } from '@/components/CollapsingHeader';
import { isClockAwake, NextAlarmHeader, useNextAlarmHeader } from '@/components/NextAlarmHeader';
import { SnoozedBanner } from '@/components/SnoozedBanner';
import { useClockAntics } from '@/components/useClockAntics';
import { useColorScheme } from '@/components/useColorScheme';
import { useNow } from '@/components/useNow';
import { useTopInset } from '@/components/useTopInset';
import Colors from '@/constants/Colors';
import { displayText, Fonts } from '@/constants/Fonts';
import { belowTopEdge } from '@/constants/Layout';
import { useAlarmsStore } from '@/lib/stores/alarms';
import { useSnoozesStore } from '@/lib/stores/snoozes';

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

  const header = useNextAlarmHeader();
  // A snoozed alarm still rings, so he stays awake for it
  const snoozes = useSnoozesStore((state) => state.snoozes);
  const antics = useClockAntics(isClockAwake(alarms, now, snoozes));
  const { scrollY, onScroll } = useHeaderScroll();

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      {alarms.length === 0 ? (
        <NothingSet now={now} />
      ) : (
        <>
          <NextAlarmHeader
            sizes={header}
            alarms={alarms}
            now={now}
            scrollY={scrollY}
            antics={antics}
          />
          <AlarmList
            alarms={sortedAlarms}
            now={now}
            header={
              <>
                <HeaderSpace sizes={header} onPoke={antics.poke} />
                <SnoozedBanner />
              </>
            }
            collapseDistance={header.distance}
            onScroll={onScroll}
            // Lets the last bell scroll clear of the add button and the tab bar
            bottomPadding={insets.bottom + 90}
            onToggle={toggleAlarm}
            onPress={openAlarm}
            onDelete={deleteAlarm}
          />
        </>
      )}
      <AddButton onPress={() => router.push('/alarm/new')} />
    </View>
  );
}

function NothingSet({ now }: { now: Date }) {
  const insets = useSafeAreaInsets();
  const topInset = useTopInset();
  const colors = Colors[useColorScheme()];
  const width = useWindowDimensions().width - insets.right;
  const size = Math.min(width * 1.13, 520);

  return (
    <View
      style={[
        styles.nothingSet,
        { paddingTop: belowTopEdge(topInset), paddingRight: insets.right + 24 },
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

const HEADLINE = displayText(44);

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    overflow: 'hidden',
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
