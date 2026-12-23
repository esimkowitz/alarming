import { useEffect, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  interpolateColor,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import Colors from '@/constants/Colors';
import { Fonts } from '@/constants/Fonts';
import { belowTopEdge } from '@/constants/Layout';
import { describeToGo, shareDone } from '@/lib/utils/challengeProgress';
import { useColorScheme } from './useColorScheme';
import { useSecondsUntil } from './useSecondsUntil';

interface ChallengeFrameProps {
  /** The current challenge, from 0 */
  number: number;
  count: number;
  /** How many of its steps are right */
  done: number;
  total: number;
  /** When the alarm rings again, if it does (ISO timestamp) */
  deadline?: string | null;
  soundIsQuiet?: boolean;
  /** Only when there is no alarm to stop */
  onClose?: () => void;
  children: ReactNode;
}

/** What every challenge has around it. The background cools from ringing to awake along the way. */
export function ChallengeFrame({
  number,
  count,
  done,
  total,
  deadline,
  soundIsQuiet,
  onClose,
  children,
}: ChallengeFrameProps) {
  const insets = useSafeAreaInsets();
  const { wake } = Colors[useColorScheme()];

  const share = shareDone({ number, count, done, total });
  const cooled = useSharedValue(share);
  useEffect(() => {
    cooled.set(withTiming(share, { duration: 500 }));
  }, [share, cooled]);
  const { steps } = wake;
  const background = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(
      cooled.get(),
      steps.map((_, index) => index / (steps.length - 1)),
      steps
    ),
  }));

  const toGo = describeToGo(done, total);

  return (
    <Animated.View
      style={[
        styles.screen,
        background,
        {
          paddingTop: belowTopEdge(insets.top),
          paddingBottom: insets.bottom + 8,
          paddingRight: insets.right + 24,
        },
      ]}
    >
      <View style={styles.status}>
        <View style={styles.progress}>
          {toGo && <Text style={[styles.strong, { color: wake.text }]}>{toGo}</Text>}
          {count > 1 && (
            <Text style={[styles.plain, { color: wake.text }]}>
              Challenge {number + 1} of {count}
            </Text>
          )}
        </View>
        {onClose && (
          <Pressable
            style={({ pressed }) => pressed && styles.pressed}
            onPress={onClose}
            hitSlop={16}
            accessibilityRole="button"
          >
            <Text style={[styles.strong, { color: wake.text }]}>Close</Text>
          </Pressable>
        )}
        <Countdown deadline={deadline} color={wake.text} />
      </View>
      {soundIsQuiet && (
        <Text style={[styles.plain, { color: wake.text }]}>
          Your volume is low. Turn it up to hear the alarm.
        </Text>
      )}
      <View style={styles.challenge}>{children}</View>
    </Animated.View>
  );
}

/** On its own, so that a tick does not draw the whole challenge again */
function Countdown({ deadline, color }: { deadline?: string | null; color: string }) {
  const secondsLeft = useSecondsUntil(deadline);
  if (secondsLeft === null) return null;

  const minutes = Math.floor(secondsLeft / 60);
  const seconds = String(secondsLeft % 60).padStart(2, '0');
  return (
    <Text style={[styles.strong, styles.countdown, { color }]}>
      Rings in {minutes}:{seconds}
    </Text>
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
    // As high as two lines, so that a chain does not move the challenge down
    minHeight: 46,
  },
  progress: {
    flex: 1,
  },
  strong: {
    fontFamily: Fonts.bold,
    fontSize: 17,
  },
  plain: {
    fontFamily: Fonts.regular,
    fontSize: 17,
  },
  pressed: {
    opacity: 0.6,
  },
  countdown: {
    fontVariant: ['tabular-nums'],
  },
  challenge: {
    flex: 1,
  },
});
