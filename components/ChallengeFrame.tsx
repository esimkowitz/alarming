import {
  createContext,
  useContext,
  useEffect,
  useLayoutEffect,
  useState,
  type ReactNode,
} from 'react';
import { Stack } from 'expo-router';
import { Platform, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, {
  interpolateColor,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import Colors from '@/constants/Colors';
import { Fonts } from '@/constants/Fonts';
import { belowTopEdge, isWideWindow } from '@/constants/Layout';
import { describeToGo, shareDone } from '@/lib/utils/challengeProgress';
import { formatSeconds } from '@/lib/utils/time';
import { LightStatusBar } from './LightStatusBar';
import { SpeakerIcon } from './ui/SpeakerIcon';
import { Switch } from './ui/Switch';
import { useColorScheme } from './useColorScheme';
import { useSecondsUntil } from './useSecondsUntil';
import { useTopInset } from './useTopInset';

/** Larger text would push the countdown into the switch beside it on a small phone */
const MAX_TEXT_SCALE = 1.8;
/** One line of the text around a challenge, at the default size */
const LINE = 22;
/** How tall the system's switch is. On Android that includes its touch target. */
const SWITCH_HEIGHT = Platform.OS === 'android' ? 48 : 30;
/** How far the challenge stays from the sides */
const PADDING = 24;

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

/**
 * How wide a challenge is, or each half of it where the window is wide
 *
 * @param gap - Between the halves
 */
export function useChallengeWidth(gap: number) {
  const insets = useSafeAreaInsets();
  const window = useWindowDimensions();
  const isWide = isWideWindow(window);
  const space = window.width - insets.right - 2 * PADDING;
  return { isWide, width: isWide ? (space - gap) / 2 : space };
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
  /** When the alarm rings again, if it does (Unix ms) */
  deadline?: number | null;
  soundIsQuiet?: boolean;
  /** Whether the alarm's sound plays now */
  soundOn?: boolean;
  /** Shows a switch for the sound, if there is an alarm to sound */
  onSoundChange?: (isOn: boolean) => void;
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
  soundOn = false,
  onSoundChange,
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

  const { fontScale } = useWindowDimensions();
  const line = LINE * Math.min(fontScale, MAX_TEXT_SCALE);
  // Not left to wrapping, which would change with the words along the way
  const isLarge = fontScale > 1.3;

  const toGo = heading ?? describeToGo(done, total);
  const left = toGo && (
    <Text style={[styles.strong, { color }]} maxFontSizeMultiplier={MAX_TEXT_SCALE}>
      {toGo}
    </Text>
  );

  return (
    <Animated.View
      style={[
        styles.screen,
        background,
        {
          paddingTop: belowTopEdge(topInset),
          paddingBottom: insets.bottom + 8,
          paddingRight: insets.right + PADDING,
        },
      ]}
    >
      {/* In the column of an iPhone Duo iOS asks this page, and otherwise the tabs below it */}
      {Platform.OS === 'ios' && (
        <Stack.Screen options={{ statusBarStyle: ownColors ? 'light' : 'auto' }} />
      )}
      {ownColors && <LightStatusBar />}
      {/* The switch is taller than small text, so it takes some of the space above */}
      <View style={[styles.top, { marginTop: Math.min(0, (line - SWITCH_HEIGHT) / 2) }]}>
        <View style={styles.first}>
          {onClose ? left : <Countdown deadline={deadline} color={color} />}
        </View>
        {onClose && (
          <Pressable
            style={({ pressed }) => pressed && styles.pressed}
            onPress={onClose}
            hitSlop={16}
            accessibilityRole="button"
          >
            <Text style={[styles.strong, { color }]} maxFontSizeMultiplier={MAX_TEXT_SCALE}>
              Close
            </Text>
          </Pressable>
        )}
        {onSoundChange && (
          <View style={styles.sound}>
            {/* The switch says it all to VoiceOver */}
            <View
              style={styles.speaker}
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
            >
              <SpeakerIcon isOn={soundOn} color={color} />
            </View>
            <Switch
              value={soundOn}
              onValueChange={onSoundChange}
              accessibilityLabel="Sound while solving"
            />
          </View>
        )}
      </View>
      {!onClose && (
        <View
          style={[
            isLarge ? styles.progressLarge : styles.progress,
            // Room for both, so that a chain does not move the challenge down
            { minHeight: isLarge && count > 1 ? 2 * line : line },
          ]}
        >
          {left}
          {count > 1 && (
            <Text
              style={[styles.plain, !isLarge && styles.atEnd, { color }]}
              maxFontSizeMultiplier={MAX_TEXT_SCALE}
            >
              Challenge {number + 1} of {count}
            </Text>
          )}
        </View>
      )}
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
function Countdown({ deadline, color }: { deadline?: number | null; color: string }) {
  const secondsLeft = useSecondsUntil(deadline);
  if (secondsLeft === null) return null;

  return (
    <Text
      style={[styles.strong, styles.countdown, { color }]}
      maxFontSizeMultiplier={MAX_TEXT_SCALE}
    >
      Rings in {formatSeconds(secondsLeft)}
    </Text>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    paddingLeft: PADDING,
  },
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    minHeight: SWITCH_HEIGHT,
  },
  first: {
    flex: 1,
  },
  // Wraps between the two texts, never within one
  progress: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    columnGap: 16,
  },
  progressLarge: {
    alignItems: 'flex-start',
  },
  atEnd: {
    marginLeft: 'auto',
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
  sound: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  // Both speakers get the same room, so that nothing moves when it is switched
  speaker: {
    width: 28,
    alignItems: 'center',
  },
  challenge: {
    flex: 1,
  },
});
