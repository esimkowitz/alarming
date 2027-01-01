import { useRouter } from 'expo-router';
import { useCallback, useMemo } from 'react';
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AddButton } from '@/components/AddButton';
import { AlarmList } from '@/components/AlarmList';
import { useCollapsingHeader } from '@/components/CollapsingHeader';
import { LivelyClock } from '@/components/LivelyClock';
import { isClockAwake, NextAlarmHeader } from '@/components/NextAlarmHeader';
import { SnoozedBanner } from '@/components/SnoozedBanner';
import { useClockAntics } from '@/components/useClockAntics';
import { useColorScheme } from '@/components/useColorScheme';
import { useNow } from '@/components/useNow';
import { useTopInset } from '@/components/useTopInset';
import Colors from '@/constants/Colors';
import { displayText, Fonts } from '@/constants/Fonts';
import { PAGE_MARGIN, belowTopEdge } from '@/constants/Layout';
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

  // A snoozed alarm still rings, so he stays awake for it
  const snoozes = useSnoozesStore((state) => state.snoozes);
  const { header, scroll, space, endRoom } = useCollapsingHeader({
    hasIntro: true,
    isAwake: isClockAwake(alarms, now, snoozes),
  });

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      {alarms.length === 0 ? (
        <NothingSet now={now} />
      ) : (
        <>
          <NextAlarmHeader {...header} alarms={alarms} now={now} />
          <AlarmList
            alarms={sortedAlarms}
            now={now}
            header={
              <>
                {space}
                <SnoozedBanner />
              </>
            }
            scroll={scroll}
            // Lets the last bell scroll clear of the add button and the tab bar
            bottomPadding={insets.bottom + 90 + endRoom}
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
  const antics = useClockAntics(true, 'upset');

  return (
    <View
      style={[
        styles.nothingSet,
        { paddingTop: belowTopEdge(topInset), paddingRight: insets.right + PAGE_MARGIN },
      ]}
    >
      <Text accessibilityRole="header" style={[styles.headline, { color: colors.text }]}>
        Nothing set
      </Text>
      <Text style={[styles.invitation, { color: colors.text }]}>
        Sleep as long as you like, or add an alarm.
      </Text>
      <Pressable
        // Decoration only, so VoiceOver passes it by
        accessible={false}
        onPress={antics.poke}
        style={{ width: size, marginLeft: (width - size) / 2 - PAGE_MARGIN, marginTop: 24 }}
      >
        <LivelyClock
          antics={antics}
          mood="upset"
          hour={now.getHours()}
          minute={now.getMinutes()}
          size={size}
        />
      </Pressable>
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
    paddingLeft: PAGE_MARGIN,
  },
  invitation: {
    fontFamily: Fonts.regular,
    fontSize: 20,
    lineHeight: 27,
    marginTop: 12,
  },
});
