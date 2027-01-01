import { type ReactNode, useState } from 'react';
import { Platform, ScrollView, StyleSheet, Text, View } from 'react-native';

import Colors from '@/constants/Colors';
import { displayText, Fonts } from '@/constants/Fonts';
import { PAGE_MARGIN, belowSideStatus, belowTopEdge } from '@/constants/Layout';
import type { Mood } from '@/lib/clock/faces';
import { BigButton } from './BigButton';
import { ClockFace } from './ClockFace';
import { HeaderButton } from './HeaderButton';
import { TEXT_BUTTON_HEIGHT, TextButton } from './TextButton';
import { useColorScheme } from './useColorScheme';
import { useNow } from './useNow';
import { usePageLayout } from './usePageLayout';
import { useTopInset } from './useTopInset';

interface Action {
  title: string;
  onPress: () => void;
  opens?: 'website';
}

interface WelcomePageProps {
  title: string;
  text?: string;
  mood: Mood;
  /** The colors of ringing, for a page with a problem */
  isAlarmed?: boolean;
  main: Action;
  second?: Action;
  /** Adds an X, for someone who has been here before */
  onClose?: () => void;
  /** Colored rows below the text. They run to the edge of the screen, so their words need a margin. */
  children?: ReactNode;
}

/** Smaller than this, it is only in the way of large text */
const SMALLEST_CLOCK = 120;
/** Its square is partly empty, so it may be larger than its place */
const CLOCK_OVERLAP = 1.12;
/** How far the buttons reach into the space above the home indicator, to leave more for the clock */
const BUTTONS_SINK = 16;

/**
 * A page of the welcome: the clock says something, and there is one main button. Stacked, or side by
 * side where there is room. The text scrolls if it does not fit, and the buttons stay in place.
 */
export function WelcomePage(props: WelcomePageProps) {
  const { title, text, mood, isAlarmed, main, second, onClose, children } = props;
  const colors = Colors[useColorScheme()];
  const { insets, isWide, width, paddingTop: belowHeader } = usePageLayout();
  const now = useNow();
  const topInset = useTopInset();
  const [place, setPlace] = useState({ width: 0, height: 0 });

  const background = isAlarmed ? colors.wake.steps[0] : colors.background;
  const color = isAlarmed ? colors.wake.text : colors.text;
  const paddingTop = onClose ? belowHeader + 8 : belowTopEdge(topInset) + 12;
  // The status icons of an iPhone Duo need the page behind them, not a colored row
  const rowsTop = insets.right > 0 ? belowSideStatus(isWide) : 0;
  const clockSize = Math.min(place.width * 1.05, place.height * CLOCK_OVERLAP, 520);

  // Android has its navigation buttons there
  const sink = Platform.OS === 'ios' ? Math.min(insets.bottom, BUTTONS_SINK) : 0;

  const clock = (
    <View
      style={[styles.clock, !isWide && [styles.stackedClock, { marginRight: insets.right }]]}
      onLayout={({ nativeEvent }) => setPlace(nativeEvent.layout)}
      pointerEvents="none"
    >
      {clockSize >= SMALLEST_CLOCK && (
        <View
          style={{
            position: 'absolute',
            left: (place.width - clockSize) / 2,
            top: (place.height - clockSize) / 2,
          }}
        >
          <ClockFace mood={mood} hour={now.getHours()} minute={now.getMinutes()} size={clockSize} />
        </View>
      )}
    </View>
  );

  return (
    <View style={[styles.page, isWide && styles.wide, { backgroundColor: background }]}>
      {onClose && <HeaderButton title="Cancel" onPress={onClose} />}
      {isWide && clock}
      <View style={isWide ? { width: width + insets.right } : styles.page}>
        <ScrollView
          style={styles.page}
          contentContainerStyle={[styles.content, { paddingTop }]}
          contentInsetAdjustmentBehavior="never"
          alwaysBounceVertical={false}
        >
          <View
            style={[
              { paddingRight: insets.right },
              children != null && [styles.aboveRows, { minHeight: rowsTop - paddingTop }],
            ]}
          >
            <Text
              accessibilityRole="header"
              style={[styles.title, { color }]}
              maxFontSizeMultiplier={1.2}
            >
              {title}
            </Text>
            {text && (
              <Text style={[styles.text, { color }]} maxFontSizeMultiplier={2}>
                {text}
              </Text>
            )}
          </View>
          {children}
          {!isWide && clock}
        </ScrollView>
        <View
          style={[
            styles.actions,
            { paddingBottom: insets.bottom - sink, paddingRight: insets.right + PAGE_MARGIN },
          ]}
        >
          <BigButton title={main.title} onPress={main.onPress} />
          {second ? (
            <TextButton
              title={second.title}
              color={color}
              onPress={second.onPress}
              isLink={second.opens !== undefined}
            />
          ) : (
            // Keeps the main button in the same place on every page
            !isWide && <View style={styles.noSecond} />
          )}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  page: {
    flex: 1,
  },
  wide: {
    flexDirection: 'row',
  },
  content: {
    flexGrow: 1,
  },
  title: {
    ...displayText(44),
    paddingHorizontal: PAGE_MARGIN,
  },
  text: {
    fontFamily: Fonts.regular,
    fontSize: 20,
    lineHeight: 27,
    paddingHorizontal: PAGE_MARGIN,
    marginTop: 12,
  },
  aboveRows: {
    paddingBottom: 20,
  },
  clock: {
    flex: 1,
    minHeight: 0,
  },
  // With the padding above the buttons, as much room below him as above
  stackedClock: {
    marginTop: 16,
    marginBottom: 8,
  },
  actions: {
    paddingHorizontal: PAGE_MARGIN,
    paddingTop: 8,
  },
  noSecond: {
    height: TEXT_BUTTON_HEIGHT,
  },
});
