import { useHeaderHeight } from 'expo-router/react-navigation';
import { useState } from 'react';
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ChallengeIcon } from '@/components/ChallengeIcon';
import { useColorScheme } from '@/components/useColorScheme';
import Colors from '@/constants/Colors';
import { displayText, Fonts } from '@/constants/Fonts';
import { belowSideStatus, belowTopEdge } from '@/constants/Layout';
import { MAX_CHALLENGES, placeOf, toggleChallenge } from '@/lib/challenges/choose';
import { useChallengeChoiceStore } from '@/lib/stores/challengeChoice';
import type { ChallengeType } from '@/lib/types';

const CHOICES: { type: ChallengeType; name: string; description: string }[] = [
  { type: 'math', name: 'Math', description: 'Three sums, no calculator' },
  { type: 'qr', name: 'Scan', description: 'A code you put far from bed' },
  { type: 'memory', name: 'Memory', description: 'Find the matching pairs' },
  { type: 'nfc', name: 'Tap a tag', description: 'Touch an NFC tag' },
];

/** Choosing up to three challenges. The editor picks them up when this screen closes. */
export default function ChallengesScreen() {
  const colors = Colors[useColorScheme()];
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const window = useWindowDimensions();

  const { choice, choose } = useChallengeChoiceStore();
  const chosen = choice?.challenges ?? [];
  const [before] = useState(chosen);
  const isFull = chosen.length >= MAX_CHALLENGES;

  // Side by side in a window that is wider than it is tall, like an open iPhone Duo
  const isWide = window.width > window.height;
  const hasSideColumn = insets.right > 0;
  const paddingTop =
    Platform.OS === 'ios' ? (hasSideColumn ? belowTopEdge(insets.top) : headerHeight) : 0;

  // The status icons of an iPhone Duo need the page behind them, not a dark row
  const rowsTop = hasSideColumn ? belowSideStatus(isWide) : 0;

  const hint = (
    <Text style={[styles.hint, { color: colors.text }]}>
      Pick up to three. You do them in this order.
    </Text>
  );

  return (
    <ScrollView
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={[
        isWide && styles.wide,
        {
          paddingTop: isWide ? 0 : paddingTop,
          paddingBottom: isWide ? 0 : insets.bottom + 24,
        },
      ]}
      contentInsetAdjustmentBehavior="never"
    >
      <View
        style={
          isWide
            ? { width: (window.width - insets.right) / 2, paddingTop }
            : { minHeight: rowsTop - paddingTop, paddingRight: insets.right }
        }
      >
        <Text
          accessibilityRole="header"
          style={[styles.headline, { color: colors.text }]}
          maxFontSizeMultiplier={1.4}
        >
          What gets you out of bed?
        </Text>
        {isWide && hint}
      </View>
      <View style={isWide && [styles.fill, { paddingTop: rowsTop }]}>
        {CHOICES.map(({ type, name, description }) => {
          const { background, text } = colors.challenges[type];
          const place = placeOf(chosen, type);
          const isDisabled = isFull && !place;
          return (
            <Pressable
              key={type}
              style={({ pressed }) => [
                styles.row,
                {
                  backgroundColor: background,
                  // The color runs to the edge of the screen, and the words do not
                  paddingRight: insets.right + 24,
                  minHeight: isWide ? (window.height - rowsTop) / CHOICES.length : 88,
                },
                (pressed || isDisabled) && styles.faint,
              ]}
              onPress={() => choose({ challenges: toggleChallenge(chosen, type, before) })}
              disabled={isDisabled}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: !!place, disabled: isDisabled }}
              accessibilityLabel={[name, place, description].filter(Boolean).join(', ')}
            >
              <ChallengeIcon type={type} size={40} color={text} />
              <View style={styles.fill}>
                <Text style={[styles.name, { color: text }]} maxFontSizeMultiplier={1.4}>
                  {name}
                </Text>
                <Text style={[styles.description, { color: text }]}>{description}</Text>
              </View>
              {/* Always as wide, so that choosing one never wraps its description */}
              <Text style={[styles.place, { color: text }]} maxFontSizeMultiplier={1.2}>
                {place}
              </Text>
            </Pressable>
          );
        })}
      </View>
      {!isWide && <View style={[styles.below, { paddingRight: insets.right }]}>{hint}</View>}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  wide: {
    flexDirection: 'row',
    flexGrow: 1,
  },
  fill: {
    flex: 1,
  },
  headline: {
    ...displayText(36),
    marginHorizontal: 24,
    marginBottom: 20,
  },
  hint: {
    fontFamily: Fonts.regular,
    fontSize: 17,
    marginHorizontal: 24,
  },
  below: {
    paddingTop: 20,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 18,
    paddingLeft: 24,
    paddingVertical: 12,
  },
  faint: {
    opacity: 0.5,
  },
  name: {
    ...displayText(26),
  },
  description: {
    fontFamily: Fonts.regular,
    fontSize: 17,
  },
  place: {
    width: 46,
    fontFamily: Fonts.bold,
    fontSize: 20,
    textAlign: 'right',
  },
});
