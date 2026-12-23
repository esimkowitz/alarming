import { useRouter } from 'expo-router';
import { useHeaderHeight } from 'expo-router/react-navigation';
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
import Svg, { Path } from 'react-native-svg';

import { ChallengeIcon } from '@/components/ChallengeIcon';
import { useColorScheme } from '@/components/useColorScheme';
import Colors from '@/constants/Colors';
import { displayText, Fonts } from '@/constants/Fonts';
import { belowSideStatus, belowTopEdge } from '@/constants/Layout';
import { placeOf } from '@/lib/challenges/choose';
import { CHALLENGE_INFO } from '@/lib/challenges/info';
import { useChallengeChoiceStore } from '@/lib/stores/challengeChoice';
import type { ChallengeType } from '@/lib/types';

const TYPES: ChallengeType[] = ['math', 'qr', 'memory', 'nfc'];

/** All challenges. Each one opens its own page, which adds it to the alarm. */
export default function ChallengesScreen() {
  const router = useRouter();
  const colors = Colors[useColorScheme()];
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const window = useWindowDimensions();

  const chosen = useChallengeChoiceStore((state) => state.choice)?.challenges ?? [];

  // Side by side in a window that is wider than it is tall, like an open iPhone Duo
  const isWide = window.width > window.height;
  const hasSideColumn = insets.right > 0;
  const paddingTop =
    Platform.OS === 'ios' ? (hasSideColumn ? belowTopEdge(insets.top) : headerHeight) : 0;

  // The status icons of an iPhone Duo need the page behind them, not a dark row
  const rowsTop = hasSideColumn ? belowSideStatus(isWide) : 0;

  const hint = (
    <Text style={[styles.hint, { color: colors.text }]}>An alarm can have up to three.</Text>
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
        {TYPES.map((type) => {
          const { name, description } = CHALLENGE_INFO[type];
          const { background, text } = colors.challenges[type];
          const place = placeOf(chosen, type);
          return (
            <Pressable
              key={type}
              style={({ pressed }) => [
                styles.row,
                {
                  backgroundColor: background,
                  // The color runs to the edge of the screen, and the words do not
                  paddingRight: insets.right + 24,
                  minHeight: isWide ? (window.height - rowsTop) / TYPES.length : 88,
                },
                pressed && styles.pressed,
              ]}
              onPress={() =>
                router.push({ pathname: '/alarm/challenge', params: { type, from: 'list' } })
              }
              accessibilityRole="button"
              accessibilityLabel={[name, place, description].filter(Boolean).join(', ')}
            >
              <ChallengeIcon type={type} size={40} color={text} />
              <View style={styles.fill}>
                <Text style={[styles.name, { color: text }]} maxFontSizeMultiplier={1.4}>
                  {name}
                </Text>
                <Text style={[styles.description, { color: text }]}>{description}</Text>
              </View>
              {place && (
                <Text style={[styles.place, { color: text }]} maxFontSizeMultiplier={1.2}>
                  {place}
                </Text>
              )}
              <Svg width={9} height={16} viewBox="0 0 9 16">
                <Path
                  d="M1 1l6 7-6 7"
                  fill="none"
                  stroke={text}
                  strokeWidth={2.4}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </Svg>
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
  pressed: {
    opacity: 0.6,
  },
  name: {
    ...displayText(26),
  },
  description: {
    fontFamily: Fonts.regular,
    fontSize: 17,
  },
  place: {
    fontFamily: Fonts.bold,
    fontSize: 20,
  },
});
