import type { ComponentRef, Ref } from 'react';
import { type LayoutChangeEvent, Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import Colors from '@/constants/Colors';
import { displayText, Fonts } from '@/constants/Fonts';
import { canReadTags } from '@/lib/codes/readTag';
import { nextTip, type Tip, type TipPlace, TIPS, tipWords } from '@/lib/onboarding/tips';
import { useColorScheme } from './useColorScheme';

const ARROW = 20;
/** The part of the arrow's square that is outside the tip */
const ARROW_OUTSIDE = 8;
/** So that a tip still fits on the screen with its buttons */
const LARGEST_TEXT = 1.6;

interface EditorTipProps {
  tip: Tip;
  /** Whether the alarm that is being made has snooze on */
  canSnooze: boolean;
  place: TipPlace;
  /** Its title, which VoiceOver goes to */
  titleRef: Ref<ComponentRef<typeof Text>>;
  onLayout: (event: LayoutChangeEvent) => void;
  /** It has to be drawn before it can be placed */
  isHidden: boolean;
  onNext: () => void;
  onSkip: () => void;
}

/** A few words that point at one part of the editor. Everything around it stays usable. */
export function EditorTip(props: EditorTipProps) {
  const { tip, canSnooze, place, titleRef, onLayout, isHidden, onNext, onSkip } = props;
  const colors = Colors[useColorScheme()].tip;
  const { about, title, text } = tipWords(tip, {
    isIos: Platform.OS === 'ios',
    hasTags: canReadTags,
    canSnooze,
  });
  const count = `${TIPS.indexOf(tip) + 1} of ${TIPS.length}`;
  const isLast = nextTip(tip) === null;

  const { side, at } = place.arrow;
  const along = at - ARROW / 2;
  const arrow =
    side === 'top' ? { top: -ARROW_OUTSIDE, left: along } : { [side]: -ARROW_OUTSIDE, top: along };

  return (
    <View
      style={[
        styles.tip,
        { backgroundColor: colors.background, left: place.left, top: place.top },
        { width: place.width, opacity: isHidden ? 0 : 1 },
      ]}
      onLayout={onLayout}
    >
      <View style={[styles.arrow, arrow, { backgroundColor: colors.background }]} />
      <Text
        ref={titleRef}
        accessibilityRole="header"
        accessibilityLabel={`Tip ${count}. ${about}. ${title}`}
        style={[styles.title, { color: colors.text }]}
        maxFontSizeMultiplier={1.3}
      >
        {title}
      </Text>
      <Text style={[styles.text, { color: colors.text }]} maxFontSizeMultiplier={LARGEST_TEXT}>
        {text}
      </Text>
      <View style={styles.bottom}>
        {/* VoiceOver has read it with the title */}
        <Text
          style={[styles.count, { color: colors.text }]}
          maxFontSizeMultiplier={LARGEST_TEXT}
          accessible={false}
          importantForAccessibility="no"
        >
          {count}
        </Text>
        {!isLast && (
          <Pressable
            style={({ pressed }) => [styles.skip, pressed && styles.pressed]}
            onPress={onSkip}
            accessibilityRole="button"
          >
            <Text
              style={[styles.buttonText, { color: colors.text }]}
              maxFontSizeMultiplier={LARGEST_TEXT}
            >
              Skip tips
            </Text>
          </Pressable>
        )}
        <Pressable
          style={({ pressed }) => [
            styles.next,
            { backgroundColor: colors.button },
            pressed && styles.pressed,
          ]}
          onPress={onNext}
          accessibilityRole="button"
        >
          <Text
            style={[styles.buttonText, { color: colors.buttonText }]}
            maxFontSizeMultiplier={LARGEST_TEXT}
          >
            {isLast ? 'Got it' : 'Next'}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  tip: {
    position: 'absolute',
    borderRadius: 20,
    paddingTop: 16,
    paddingHorizontal: 18,
    paddingBottom: 14,
    boxShadow: '0 8px 28px rgba(0, 0, 0, 0.28)',
  },
  arrow: {
    position: 'absolute',
    width: ARROW,
    height: ARROW,
    borderRadius: 4,
    transform: [{ rotate: '45deg' }],
  },
  title: {
    ...displayText(23),
  },
  text: {
    fontFamily: Fonts.regular,
    fontSize: 17,
    lineHeight: 23,
    marginTop: 6,
  },
  bottom: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'flex-end',
    columnGap: 18,
    marginTop: 10,
  },
  count: {
    marginRight: 'auto',
    fontFamily: Fonts.regular,
    fontSize: 17,
  },
  skip: {
    minHeight: 44,
    justifyContent: 'center',
  },
  next: {
    minWidth: 76,
    minHeight: 44,
    borderRadius: 28,
    paddingHorizontal: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonText: {
    fontFamily: Fonts.bold,
    fontSize: 17,
  },
  pressed: {
    opacity: 0.6,
  },
});
