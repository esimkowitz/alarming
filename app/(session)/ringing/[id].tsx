import { snoozeAlarm, stopAlarm } from 'expo-alarm';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { BigButton } from '@/components/BigButton';
import { DoubleVision } from '@/components/DoubleVision';
import { useColorScheme } from '@/components/useColorScheme';
import { useNow } from '@/components/useNow';
import { WakeLayout } from '@/components/WakeLayout';
import Colors from '@/constants/Colors';
import { Fonts } from '@/constants/Fonts';
import { useActiveAlarmStore } from '@/lib/stores/activeAlarm';
import { useAlarmsStore } from '@/lib/stores/alarms';
import { formatTime, splitTime } from '@/lib/utils/time';

export default function RingingScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { wake } = Colors[useColorScheme()];
  const now = useNow();

  const alarm = useAlarmsStore((state) => state.alarms.find((a) => a.id === id));
  const { activeAlarm, snooze: storeSnooze, dismiss: storeDismiss } = useActiveAlarmStore();

  // On iOS the native engine reports what happens next, and useAlarmRouting
  // changes the screen. On Android this screen does both.
  const isAndroid = Platform.OS === 'android';

  const goHome = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/');
    }
  };

  const handleSnooze = async () => {
    if (!alarm) return;

    await snoozeAlarm(alarm.id, alarm.snoozeDurationMinutes);
    if (isAndroid) {
      storeSnooze();
      goHome();
    }
  };

  const handleStop = async () => {
    if (!alarm) return;

    const hasChallenge = alarm.challenges.length > 0;
    await stopAlarm(alarm.id, hasChallenge);
    if (isAndroid && !hasChallenge) {
      storeDismiss();
      goHome();
    }
  };

  const snoozesLeft =
    activeAlarm?.snoozesLeft ?? (alarm ? alarm.maxSnoozes - (activeAlarm?.snoozeCount ?? 0) : 0);
  const canSnooze = snoozesLeft > 0 && !activeAlarm?.inChallengeMode;
  // With its snoozes used up, even an alarm without a challenge asks for one. Only iOS counts them.
  const needsChallenge =
    !!alarm &&
    (alarm.challenges.length > 0 || (alarm.maxSnoozes > 0 && activeAlarm?.snoozesLeft === 0));

  const { time } = splitTime(now.getHours(), now.getMinutes());

  return (
    <WakeLayout
      background={wake.steps[0]}
      mood="startled"
      clock={{ ofWidth: 1.13, ofHeight: 0.55 }}
      text={(width) => {
        // "10:45" is wider than "7:00", and neither may touch the edges with its ghosts
        const timeSize = width * (time.length > 4 ? 0.28 : 0.338);
        return (
          <View style={styles.text}>
            <Text style={[styles.label, { color: wake.text }]} numberOfLines={2}>
              {alarm?.label ?? 'Alarm not found'}
            </Text>
            <DoubleVision
              size={timeSize}
              blur={timeSize * 0.15}
              color={wake.text}
              accessibilityLabel={formatTime(now.getHours(), now.getMinutes())}
            >
              {time}
            </DoubleVision>
          </View>
        );
      }}
      actions={
        alarm && (
          <View style={styles.buttons}>
            <BigButton
              title={needsChallenge ? 'Wake up and stop it' : 'Stop'}
              onPress={handleStop}
            />
            {canSnooze && (
              <Pressable style={styles.snooze} onPress={handleSnooze} accessibilityRole="button">
                <Text style={[styles.snoozeText, { color: wake.text }]}>
                  Snooze {alarm.snoozeDurationMinutes} min, {snoozesLeft} left
                </Text>
              </Pressable>
            )}
          </View>
        )
      }
    />
  );
}

const styles = StyleSheet.create({
  text: {
    alignItems: 'center',
    gap: 10,
  },
  label: {
    fontFamily: Fonts.bold,
    fontSize: 22,
    paddingHorizontal: 24,
    textAlign: 'center',
  },
  buttons: {
    gap: 6,
  },
  snooze: {
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  snoozeText: {
    fontFamily: Fonts.bold,
    fontSize: 17,
  },
});
