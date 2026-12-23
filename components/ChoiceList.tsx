import { useHeaderHeight } from 'expo-router/react-navigation';
import type { ReactNode } from 'react';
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

import Colors from '@/constants/Colors';
import { displayText, Fonts } from '@/constants/Fonts';
import { belowSideStatus, belowTopEdge } from '@/constants/Layout';
import { useColorScheme } from './useColorScheme';

export interface Choice {
  key: string;
  icon: (color: string) => ReactNode;
  title: string;
  description: string;
  /** A short word before the arrow */
  note?: string;
  colors: { background: string; text: string };
  onPress: () => void;
}

interface ChoiceListProps {
  headline: string;
  /** Right under the headline */
  intro?: string;
  /** What is good to know once the rows are read */
  hint?: string;
  choices: Choice[];
  isLarge?: boolean;
  /** Below everything else */
  children?: ReactNode;
}

/** A headline and colored rows that each open a screen. */
export function ChoiceList({
  headline,
  intro,
  hint,
  choices,
  isLarge = false,
  children,
}: ChoiceListProps) {
  const colors = Colors[useColorScheme()];
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const window = useWindowDimensions();

  // Side by side in a window that is wider than it is tall, like an open iPhone Duo
  const isWide = window.width > window.height;
  const hasSideColumn = insets.right > 0;
  const paddingTop =
    Platform.OS === 'ios' ? (hasSideColumn ? belowTopEdge(insets.top) : headerHeight) : 0;

  // The status icons of an iPhone Duo need the page behind them, not a dark row
  const rowsTop = hasSideColumn ? belowSideStatus(isWide) : 0;
  const rowHeight = isLarge ? 104 : 88;
  const share = Math.min((window.height - rowsTop) / choices.length, 160);

  const below = (
    <>
      {hint && <Text style={[styles.words, { color: colors.text }]}>{hint}</Text>}
      {children}
    </>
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
        style={[
          styles.heading,
          isWide
            ? { width: (window.width - insets.right) / 2, paddingTop }
            : { minHeight: rowsTop - paddingTop, paddingRight: insets.right },
        ]}
      >
        <Text
          accessibilityRole="header"
          style={[isLarge ? styles.largeHeadline : styles.headline, { color: colors.text }]}
          maxFontSizeMultiplier={isLarge ? 1.2 : 1.4}
        >
          {headline}
        </Text>
        {intro && <Text style={[styles.words, { color: colors.text }]}>{intro}</Text>}
        {isWide && below}
      </View>
      <View style={isWide && [styles.fill, { paddingTop: rowsTop }]}>
        {choices.map(({ key, ...choice }) => (
          <ChoiceRow
            key={key}
            {...choice}
            isLarge={isLarge}
            rightInset={insets.right}
            minHeight={isWide ? Math.max(share, rowHeight) : rowHeight}
          />
        ))}
      </View>
      {!isWide && <View style={[styles.below, { paddingRight: insets.right }]}>{below}</View>}
    </ScrollView>
  );
}

interface ChoiceRowProps extends Omit<Choice, 'key'> {
  isLarge: boolean;
  minHeight: number;
  /** The color runs to the edge of the screen, and the words do not */
  rightInset: number;
}

function ChoiceRow({
  icon,
  title,
  description,
  note,
  colors: { background, text },
  onPress,
  isLarge,
  minHeight,
  rightInset,
}: ChoiceRowProps) {
  return (
    <Pressable
      style={({ pressed }) => [
        styles.row,
        { backgroundColor: background, paddingRight: rightInset + 24, minHeight },
        pressed && styles.pressed,
      ]}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={[title, note, description].filter(Boolean).join(', ')}
    >
      {icon(text)}
      <View style={styles.fill}>
        <Text
          style={[isLarge ? styles.largeTitle : styles.title, { color: text }]}
          maxFontSizeMultiplier={1.4}
        >
          {title}
        </Text>
        <Text style={[styles.description, { color: text }]}>{description}</Text>
      </View>
      {note && (
        <Text style={[styles.note, { color: text }]} maxFontSizeMultiplier={1.2}>
          {note}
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
}

const styles = StyleSheet.create({
  wide: {
    flexDirection: 'row',
    flexGrow: 1,
  },
  fill: {
    flex: 1,
  },
  heading: {
    gap: 12,
    paddingBottom: 20,
  },
  headline: {
    ...displayText(36),
    marginHorizontal: 24,
  },
  largeHeadline: {
    ...displayText(44),
    marginHorizontal: 24,
  },
  words: {
    fontFamily: Fonts.regular,
    fontSize: 17,
    marginHorizontal: 24,
  },
  below: {
    gap: 12,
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
  title: {
    ...displayText(26),
  },
  largeTitle: {
    ...displayText(30),
  },
  description: {
    fontFamily: Fonts.regular,
    fontSize: 17,
  },
  note: {
    fontFamily: Fonts.bold,
    fontSize: 20,
  },
});
