import * as Haptics from 'expo-haptics';
import { useRef, useState } from 'react';
import { AccessibilityInfo, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import Colors from '@/constants/Colors';
import { displayText, Fonts } from '@/constants/Fonts';
import { isWideWindow } from '@/constants/Layout';
import { createSums } from '@/lib/challenges/math';
import { DoubleVision } from '../DoubleVision';
import { useColorScheme } from '../useColorScheme';
import { NumberPad } from './NumberPad';
import type { ChallengeProps } from './types';

const MAX_DIGITS = 3;

function encourage(done: number, total: number): string {
  if (done === 0) return 'Every right answer makes the sums sharper.';
  if (done === total) return 'All right!';
  return done === total - 1 ? 'Nearly there.' : 'Getting clearer.';
}

/** Sums that come into focus, one right answer at a time. */
export function MathChallenge({ challenge, done, total, onStep, onMistake }: ChallengeProps) {
  const { wake } = Colors[useColorScheme()];
  const insets = useSafeAreaInsets();
  const window = useWindowDimensions();

  const [sums] = useState(() => createSums(challenge.level, total));
  const [answer, setAnswer] = useState('');
  const [isWrong, setIsWrong] = useState(false);
  // The last sum stays while the screen closes
  const index = Math.min(done, sums.length - 1);
  const sum = sums[index];

  // A second tap on OK, before the next sum is there, must not answer that one too
  const answered = useRef(0);

  const shift = useSharedValue(0);
  const shake = useAnimatedStyle(() => ({ transform: [{ translateX: shift.get() }] }));

  const check = () => {
    if (answer === '' || answered.current !== done) return;
    setAnswer('');

    if (Number(answer) === sum.answer) {
      answered.current += 1;
      setIsWrong(false);
      onStep();
      const next = sums.at(index + 1);
      if (next && done + 1 < total) {
        AccessibilityInfo.announceForAccessibilityWithOptions(next.spoken, { queue: true });
      }
      return;
    }

    setIsWrong(true);
    onMistake();
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(console.error);
    AccessibilityInfo.announceForAccessibility(`Not quite. ${sum.spoken}`);
    shift.set(withSequence(...[-12, 10, -7, 4, 0].map((to) => withTiming(to, { duration: 60 }))));
  };

  const isWide = isWideWindow(window);
  const space = window.width - insets.right - 48;
  const width = isWide ? (space - 24) / 2 : space;
  // On one line, with room for the ghosts
  const size = Math.min(76, (width - 24) / (sum.text.length * 0.62));

  return (
    <View style={[styles.math, isWide && styles.wide]}>
      <View style={[styles.question, isWide ? { width } : styles.fill]}>
        <DoubleVision
          size={size}
          blur={12 * (1 - done / total)}
          color={wake.text}
          style={{ letterSpacing: size * 0.05 }}
          accessibilityLabel={sum.spoken}
        >
          {sum.text}
        </DoubleVision>
        <Animated.View
          style={[styles.answer, { borderBottomColor: wake.text }, shake]}
          accessible
          accessibilityLabel="Your answer"
          accessibilityValue={{ text: answer || 'empty' }}
        >
          <Text style={[styles.digits, { color: wake.text }]} allowFontScaling={false}>
            {answer}
          </Text>
        </Animated.View>
        <Text style={[styles.hint, { color: wake.text }]} maxFontSizeMultiplier={1.4}>
          {isWrong ? 'Not quite. Have another look.' : encourage(done, total)}
        </Text>
      </View>
      <View style={{ width }}>
        <NumberPad
          onDigit={(digit) => {
            setAnswer((typed) => (typed.length < MAX_DIGITS ? typed + digit : typed));
            setIsWrong(false);
          }}
          onDelete={() => setAnswer((typed) => typed.slice(0, -1))}
          onDone={check}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  math: {
    flex: 1,
  },
  wide: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 24,
  },
  fill: {
    flex: 1,
    // Folding a phone turns the halves into a stack, and the layout engine then keeps the old width
    // as the height to start from. Without this, the number pad ends up below the screen.
    flexShrink: 1,
  },
  question: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  answer: {
    minWidth: 150,
    height: 78,
    marginTop: 10,
    alignItems: 'center',
    justifyContent: 'center',
    borderBottomWidth: 6,
  },
  digits: {
    ...displayText(56),
  },
  hint: {
    fontFamily: Fonts.semibold,
    fontSize: 17,
    minHeight: 46,
    marginTop: 14,
    textAlign: 'center',
  },
});
