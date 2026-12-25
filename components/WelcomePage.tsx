import { type ReactNode, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import Colors from '@/constants/Colors';
import { displayText, Fonts } from '@/constants/Fonts';
import { belowTopEdge } from '@/constants/Layout';
import { BigButton } from './BigButton';
import { ClockFace, type Mood } from './ClockFace';
import { HeaderButton } from './HeaderButton';
import { useColorScheme } from './useColorScheme';
import { useNow } from './useNow';
import { usePageLayout } from './usePageLayout';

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
  /** Below the text, as wide as the page */
  children?: ReactNode;
}

/** Smaller than this, it is only in the way of large text */
const SMALLEST_CLOCK = 120;
/** Its square is partly empty, so it may be larger than its place */
const CLOCK_OVERLAP = 1.12;

/**
 * A page of the welcome: the clock says something, and there is one main button. Stacked, or side by
 * side where there is room. The text scrolls if it does not fit, and the buttons stay in place.
 */
export function WelcomePage(props: WelcomePageProps) {
  const { title, text, mood, isAlarmed, main, second, onClose, children } = props;
  const colors = Colors[useColorScheme()];
  const { insets, isWide, width, paddingTop: belowHeader } = usePageLayout();
  const now = useNow();
  const [place, setPlace] = useState({ width: 0, height: 0 });

  const background = isAlarmed ? colors.wake.steps[0] : colors.background;
  const color = isAlarmed ? colors.wake.text : colors.text;
  const clockSize = Math.min(place.width * 1.05, place.height * CLOCK_OVERLAP, 520);

  const clock = (
    <View
      style={styles.clock}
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
    <View
      style={[
        styles.page,
        isWide && styles.wide,
        { backgroundColor: background, paddingRight: insets.right },
      ]}
    >
      {onClose && <HeaderButton title="Cancel" onPress={onClose} />}
      {isWide && clock}
      <View style={isWide ? { width } : styles.page}>
        <ScrollView
          style={styles.page}
          contentContainerStyle={[
            styles.content,
            { paddingTop: onClose ? belowHeader + 8 : belowTopEdge(insets.top) + 12 },
          ]}
          contentInsetAdjustmentBehavior="never"
          alwaysBounceVertical={false}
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
          {children}
          {!isWide && clock}
        </ScrollView>
        <View style={[styles.actions, { paddingBottom: insets.bottom }]}>
          <BigButton title={main.title} onPress={main.onPress} />
          {second ? (
            <Pressable
              style={({ pressed }) => [styles.second, pressed && styles.pressed]}
              onPress={second.onPress}
              accessibilityRole={second.opens ? 'link' : 'button'}
            >
              <Text style={[styles.secondTitle, { color }]} maxFontSizeMultiplier={1.6}>
                {second.title}
              </Text>
            </Pressable>
          ) : (
            // Keeps the main button in the same place on every page
            !isWide && <View style={styles.second} />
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
    paddingHorizontal: 24,
  },
  text: {
    fontFamily: Fonts.regular,
    fontSize: 20,
    lineHeight: 27,
    paddingHorizontal: 24,
    marginTop: 12,
  },
  clock: {
    flex: 1,
    minHeight: 0,
  },
  actions: {
    paddingHorizontal: 24,
    paddingTop: 8,
  },
  second: {
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondTitle: {
    fontFamily: Fonts.bold,
    fontSize: 17,
  },
  pressed: {
    opacity: 0.6,
  },
});
