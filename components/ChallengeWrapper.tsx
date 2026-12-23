import { dismissAlarm, extendChallengeDeadline } from 'expo-alarm';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useRef, type ReactNode } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import Colors from '@/constants/Colors';
import { Fonts } from '@/constants/Fonts';
import { useActiveAlarmStore } from '@/lib/stores/activeAlarm';
import { BigButton } from './BigButton';
import { DoubleVision } from './DoubleVision';
import { useColorScheme } from './useColorScheme';
import { useSecondsUntil } from './useSecondsUntil';

interface ChallengeWrapperProps {
  title: string;
  subtitle: string;
  children?: ReactNode;
}

/**
 * The frame around every challenge: when the alarm rings again, more time for
 * whoever is still trying, and what happens at the end. The button stands in for
 * the real challenges until they are built.
 */
export function ChallengeWrapper({ title, subtitle, children }: ChallengeWrapperProps) {
  const { alarmId } = useLocalSearchParams<{ alarmId: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { wake } = Colors[useColorScheme()];

  const { activeAlarm, completeChallenge } = useActiveAlarmStore();
  const secondsLeft = useSecondsUntil(activeAlarm?.challengeDeadline);
  const lastExtension = useRef(0);

  const giveMoreTime = async () => {
    if (!alarmId || Date.now() - lastExtension.current < 2000) return;

    lastExtension.current = Date.now();
    await extendChallengeDeadline(alarmId);
    // The native engine reports the new deadline on iOS
    if (Platform.OS === 'android') useActiveAlarmStore.getState().extendChallengeDeadline();
  };

  const complete = async () => {
    if (!alarmId) return;

    await dismissAlarm(alarmId);
    // The native engine reports that the alarm is over, and useAlarmRouting goes home
    if (Platform.OS === 'ios') return;

    completeChallenge();
    if (router.canDismiss()) router.dismissAll();
    router.replace('/');
  };

  const minutes = Math.floor((secondsLeft ?? 0) / 60);
  const seconds = String((secondsLeft ?? 0) % 60).padStart(2, '0');

  return (
    <View
      style={[
        styles.screen,
        {
          backgroundColor: wake.steps[0],
          paddingTop: insets.top + 8,
          paddingBottom: insets.bottom + 8,
          paddingRight: insets.right + 24,
        },
      ]}
      onTouchStart={() => void giveMoreTime().catch(console.error)}
    >
      <View style={styles.status}>
        {activeAlarm?.soundIsQuiet && (
          <Text style={[styles.statusText, styles.hint, { color: wake.text }]}>
            Your volume is low. Turn it up to hear the alarm.
          </Text>
        )}
        {secondsLeft !== null && (
          <Text style={[styles.statusText, styles.countdown, { color: wake.text }]}>
            Rings in {minutes}:{seconds}
          </Text>
        )}
      </View>

      <View style={styles.content}>
        <DoubleVision size={46} blur={8} color={wake.text} style={styles.title}>
          {title}
        </DoubleVision>
        <Text style={[styles.subtitle, { color: wake.text }]}>{subtitle}</Text>
        {children}
      </View>

      <BigButton title="Complete challenge" onPress={() => void complete().catch(console.error)} />
      <Text style={[styles.note, { color: wake.text }]}>
        This button stands in for the real challenge, which is not built yet.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    paddingLeft: 24,
  },
  status: {
    flexDirection: 'row',
    gap: 16,
  },
  statusText: {
    fontFamily: Fonts.bold,
    fontSize: 17,
  },
  hint: {
    flex: 1,
  },
  countdown: {
    marginLeft: 'auto',
    fontVariant: ['tabular-nums'],
  },
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    textAlign: 'center',
  },
  subtitle: {
    fontFamily: Fonts.semibold,
    fontSize: 17,
    marginTop: 14,
    textAlign: 'center',
  },
  note: {
    fontFamily: Fonts.regular,
    fontSize: 14,
    marginTop: 12,
    textAlign: 'center',
  },
});
