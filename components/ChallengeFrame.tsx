import {
  createContext,
  useContext,
  useEffect,
  useLayoutEffect,
  useState,
  type ReactNode,
} from 'react';
import { Stack } from 'expo-router';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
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
import { LightStatusBar } from './LightStatusBar';
import { useColorScheme } from './useColorScheme';
import { useSecondsUntil } from './useSecondsUntil';
import { useTopInset } from './useTopInset';

interface FrameColors {
  background: string;
  text: string;
}

const SetFrameColors = createContext<(colors: FrameColors | null) => void>(() => {});

/** For a challenge that has colors of its own, while it is shown. The background must be dark. */
export function useFrameColors(colors: FrameColors) {
  const setColors = useContext(SetFrameColors);
  // Before anything is drawn, so that no other color flashes up
  useLayoutEffect(() => {
    setColors(colors);
    return () => setColors(null);
  }, [colors, setColors]);
}

interface ChallengeFrameProps {
  /** The current challenge, from 0 */
  number: number;
  count: number;
  /** How many of its steps are right */
  done: number;
  total: number;
  /** Says what to do, in place of how much is left */
  heading?: string;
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
  heading,
  deadline,
  soundIsQuiet,
  onClose,
  children,
}: ChallengeFrameProps) {
  const insets = useSafeAreaInsets();
  const topInset = useTopInset();
  const { wake } = Colors[useColorScheme()];
  const [ownColors, setOwnColors] = useState<FrameColors | null>(null);
  const color = ownColors?.text ?? wake.text;

  const share = shareDone({ number, count, done, total });
  const cooled = useSharedValue(share);
  useEffect(() => {
    cooled.set(withTiming(share, { duration: 500 }));
  }, [share, cooled]);
  const { steps } = wake;
  const ownBackground = ownColors?.background;
  const background = useAnimatedStyle(() => ({
    backgroundColor:
      ownBackground ??
      interpolateColor(
        cooled.get(),
        steps.map((_, index) => index / (steps.length - 1)),
        steps
      ),
  }));

  const toGo = heading ?? describeToGo(done, total);

  return (
    <Animated.View
      style={[
        styles.screen,
        background,
        {
          paddingTop: belowTopEdge(topInset),
          paddingBottom: insets.bottom + 8,
          paddingRight: insets.right + 24,
        },
      ]}
    >
      {/* In the column of an iPhone Duo iOS asks this page, and otherwise the tabs below it */}
      {Platform.OS === 'ios' && (
        <Stack.Screen options={{ statusBarStyle: ownColors ? 'light' : 'auto' }} />
      )}
      {ownColors && <LightStatusBar />}
      <View style={styles.status}>
        <View style={styles.progress}>
          {toGo && <Text style={[styles.strong, { color }]}>{toGo}</Text>}
          {count > 1 && (
            <Text style={[styles.plain, { color }]}>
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
            <Text style={[styles.strong, { color }]}>Close</Text>
          </Pressable>
        )}
        <Countdown deadline={deadline} color={color} />
      </View>
      {soundIsQuiet && (
        <Text style={[styles.plain, { color }]}>
          Your volume is low. Turn it up to hear the alarm.
        </Text>
      )}
      <SetFrameColors value={setOwnColors}>
        <View style={styles.challenge}>{children}</View>
      </SetFrameColors>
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
