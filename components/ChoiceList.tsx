import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated from 'react-native-reanimated';

import Colors from '@/constants/Colors';
import { displayText, Fonts } from '@/constants/Fonts';
import { belowSideStatus } from '@/constants/Layout';
import type { Accessory } from './ClockGear';
import {
  CollapsingHeader,
  type HeaderSizes,
  HeaderSpace,
  useHeaderScroll,
} from './CollapsingHeader';
import { Arrow } from './SettingRow';
import { useClockAntics } from './useClockAntics';
import { useColorScheme } from './useColorScheme';
import { usePageLayout } from './usePageLayout';

interface Choice {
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
  /** Takes the place of the headline on a narrow page, and gets smaller as it is scrolled */
  collapsing?: { sizes: HeaderSizes; accessory: Accessory; hasButton: boolean };
}

/** A headline and colored rows that each open a screen. */
export function ChoiceList({
  headline,
  intro,
  hint,
  choices,
  isLarge = false,
  children,
  collapsing,
}: ChoiceListProps) {
  const colors = Colors[useColorScheme()];
  const { insets, window, isWide, width, paddingTop } = usePageLayout();
  const { scrollY, onScroll } = useHeaderScroll();
  const antics = useClockAntics(true);
  const header = isWide ? undefined : collapsing;

  // The status icons of an iPhone Duo need the page behind them, not a dark row
  const rowsTop = insets.right > 0 ? belowSideStatus(isWide) : 0;
  const rowHeight = isLarge ? 104 : 88;
  const share = Math.min((window.height - rowsTop) / choices.length, 160);

  const below = (
    <>
      {hint && <Text style={[styles.words, { color: colors.text }]}>{hint}</Text>}
      {children}
    </>
  );

  const list = (
    <Animated.ScrollView
      style={{ backgroundColor: colors.background }}
      {...(header && {
        onScroll,
        scrollEventThrottle: 16,
        snapToOffsets: [0, header.sizes.distance],
        snapToEnd: false,
      })}
      contentContainerStyle={[
        isWide && styles.wide,
        {
          paddingTop: isWide || header ? 0 : paddingTop,
          paddingBottom: isWide ? 0 : insets.bottom + 24,
        },
      ]}
      contentInsetAdjustmentBehavior="never"
    >
      {header && <HeaderSpace sizes={header.sizes} onPoke={antics.poke} />}
      <View
        style={[
          styles.heading,
          isWide
            ? { width, paddingTop }
            : {
                minHeight: header ? 0 : rowsTop - paddingTop,
                paddingRight: insets.right,
              },
        ]}
      >
        {!header && (
          <Text
            accessibilityRole="header"
            style={[isLarge ? styles.largeHeadline : styles.headline, { color: colors.text }]}
            maxFontSizeMultiplier={isLarge ? 1.2 : 1.4}
          >
            {headline}
          </Text>
        )}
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
    </Animated.ScrollView>
  );

  if (!header) return list;

  // "Codes and tags" on two lines, which move onto one
  const last = headline.lastIndexOf(' ');
  return (
    <View style={[styles.fill, { backgroundColor: colors.background }]}>
      <CollapsingHeader
        sizes={header.sizes}
        scrollY={scrollY}
        antics={antics}
        title={[headline.slice(0, last), headline.slice(last + 1)]}
        accessory={header.accessory}
        hour={0}
        minute={0}
      />
      {list}
    </View>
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
      <Arrow opens="screen" color={text} />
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
