import * as Haptics from 'expo-haptics';
import { useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputInstance,
} from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import Colors, { Brand } from '@/constants/Colors';
import { displayText, Fonts } from '@/constants/Fonts';
import {
  isStuck,
  refusalsAfter,
  sentenceFor,
  type,
  wordsDone,
  type Typed,
} from '@/lib/challenges/typing';
import { useColorScheme } from '../useColorScheme';
import type { ChallengeProps } from './types';

const PROBLEMS: Record<NonNullable<Typed['problem']>, string> = {
  wrong: 'Not quite. Check the next letter.',
  pasted: 'One letter at a time.',
};

/** How see-through the part still to type is, as the end of a hex color: 62% */
const UNTYPED = '9E';

/** How far apart the ghosts of what is still to type start */
const BLUR = 5;

const NOTHING: Typed = { field: '', typed: '', problem: null };

/** Copy a sentence exactly. It comes into focus word by word, with the phone's own keyboard. */
export function TypingChallenge({
  challenge,
  done,
  total,
  onStep,
  onMistake,
  onFallback,
}: ChallengeProps) {
  const scheme = useColorScheme();
  const { wake } = Colors[scheme];

  const [sentence] = useState(() => sentenceFor(challenge));
  // A new object after each change, which also puts back what was right in the field
  const [{ field, typed, problem }, setNow] = useState<Typed>(NOTHING);
  // Stays once it is there, so that it does not go away under a finger
  const [hasWayOut, setHasWayOut] = useState(false);
  // Two letters can both come before the screen has updated
  const latest = useRef(NOTHING);
  const refusals = useRef(0);
  const reported = useRef(0);
  const input = useRef<TextInputInstance>(null);

  const shift = useSharedValue(0);
  const shake = useAnimatedStyle(() => ({ transform: [{ translateX: shift.get() }] }));

  const change = (text: string) => {
    const before = latest.current;
    const next = type(sentence, before.field, text);
    latest.current = next;
    setNow(next);
    refusals.current = refusalsAfter(refusals.current, before.typed, next);
    if (isStuck(refusals.current)) setHasWayOut(true);

    if (next.problem) {
      onMistake();
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(console.error);
      shift.set(withSequence(...[-10, 8, -5, 0].map((to) => withTiming(to, { duration: 60 }))));
      return;
    }
    // Deleting and typing a word again must not count it twice
    const words = wordsDone(sentence, next.typed);
    while (reported.current < words) {
      reported.current += 1;
      onStep();
    }
  };

  const rest = sentence.slice(typed.length);
  const blur = BLUR * (1 - done / total);

  /** The sentence in one color, so that all layers break its lines alike */
  const layer = (typedColor: string, restColor: string, cursorColor: string) => (
    <>
      <Text style={{ color: typedColor }}>{typed}</Text>
      {rest !== '' && (
        <Text style={{ color: restColor }}>
          {/* Marks where to go on */}
          <Text style={[styles.next, { textDecorationColor: cursorColor }]}>
            {rest.slice(0, 1)}
          </Text>
          {rest.slice(1)}
        </Text>
      )}
    </>
  );

  return (
    <KeyboardAvoidingView
      style={styles.typing}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView keyboardShouldPersistTaps="always" contentContainerStyle={styles.content}>
        <Text style={[styles.intro, { color: wake.text }]}>Copy this exactly</Text>
        <Pressable onPress={() => input.current?.focus()} accessible={false}>
          <Animated.View style={shake}>
            {blur > 0.5 &&
              wake.ghosts.map((ghost, index) => (
                <Text
                  key={ghost}
                  style={[
                    styles.sentence,
                    StyleSheet.absoluteFill,
                    { transform: [{ translateX: index === 0 ? -blur : blur }] },
                  ]}
                  allowFontScaling={false}
                  accessibilityElementsHidden
                  importantForAccessibility="no-hide-descendants"
                >
                  {layer('transparent', ghost, 'transparent')}
                </Text>
              ))}
            <Text style={styles.sentence} allowFontScaling={false}>
              {layer(wake.text, `${wake.text}${UNTYPED}`, Brand.red)}
            </Text>
          </Animated.View>
        </Pressable>
        <Text style={[styles.hint, { color: wake.text }]} accessibilityLiveRegion="polite">
          {problem ? PROBLEMS[problem] : 'Autocorrect and paste are off.'}
        </Text>
        {hasWayOut && (
          <Pressable
            style={({ pressed }) => [styles.link, pressed && styles.pressed]}
            onPress={() => onFallback('cannotType')}
            accessibilityRole="button"
          >
            <Text style={[styles.linkText, { color: wake.text }]} maxFontSizeMultiplier={1.4}>
              Can’t type it? Solve five sums instead
            </Text>
          </Pressable>
        )}
      </ScrollView>
      {/* Out of sight: the sentence itself shows what is typed */}
      <View style={styles.field}>
        <TextInput
          ref={input}
          value={field}
          onChangeText={change}
          autoFocus
          autoCapitalize="sentences"
          autoCorrect={false}
          spellCheck={false}
          autoComplete="off"
          textContentType="none"
          importantForAutofill="no"
          smartInsertDelete={false}
          contextMenuHidden
          caretHidden
          keyboardAppearance={scheme}
          submitBehavior="submit"
          accessibilityLabel={`Copy this sentence: ${sentence}`}
        />
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  typing: {
    flex: 1,
  },
  content: {
    paddingTop: 16,
    paddingBottom: 12,
  },
  intro: {
    fontFamily: Fonts.semibold,
    fontSize: 17,
    marginBottom: 14,
  },
  sentence: {
    ...displayText(36),
  },
  next: {
    textDecorationLine: 'underline',
  },
  hint: {
    fontFamily: Fonts.regular,
    fontSize: 17,
    marginTop: 18,
  },
  link: {
    minHeight: 48,
    justifyContent: 'center',
  },
  linkText: {
    fontFamily: Fonts.bold,
    fontSize: 17,
  },
  pressed: {
    opacity: 0.6,
  },
  field: {
    height: 1,
    opacity: 0,
  },
});
