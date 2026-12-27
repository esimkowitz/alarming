import { useEffect } from 'react';
import { StyleSheet, Text, View, type StyleProp, type TextStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import Colors from '@/constants/Colors';
import { displayText } from '@/constants/Fonts';
import { GHOST_OPACITY } from '@/lib/clock/drawing';
import { useColorScheme } from './useColorScheme';

interface DoubleVisionProps {
  children: string;
  size: number;
  /** How far apart the ghosts are. 0 is in focus. */
  blur: number;
  color: string;
  style?: StyleProp<TextStyle>;
  /** What VoiceOver says instead of the text */
  accessibilityLabel?: string;
}

/**
 * Text seen double, like the clock in the app icon: red to the left and teal to the right, each
 * showing through the other. The text itself is always sharp.
 */
export function DoubleVision({
  children,
  size,
  blur,
  color,
  style,
  accessibilityLabel,
}: DoubleVisionProps) {
  const text = [displayText(size), style];
  const { ghosts } = Colors[useColorScheme()].wake;

  return (
    <View accessible accessibilityRole="header" accessibilityLabel={accessibilityLabel ?? children}>
      {ghosts.map((ghost, index) => (
        <Ghost key={ghost} style={[text, { color: ghost }]} blur={index === 0 ? -blur : blur}>
          {children}
        </Ghost>
      ))}
      <Text allowFontScaling={false} style={[text, { color }]}>
        {children}
      </Text>
    </View>
  );
}

/** Slides to its new place, or is there at once with Reduce Motion on. */
function Ghost({
  children,
  blur,
  style,
}: {
  children: string;
  /** Below 0 is to the left */
  blur: number;
  style: StyleProp<TextStyle>;
}) {
  const offset = useSharedValue(blur);
  useEffect(() => {
    offset.set(withTiming(blur, { duration: 500 }));
  }, [blur, offset]);

  const slide = useAnimatedStyle(() => ({
    // Exactly behind the text, it would still show around the edges. On the whole text and not in its
    // color, or it would be darker where two letters touch.
    opacity: Math.abs(offset.get()) < 0.5 ? 0 : GHOST_OPACITY,
    transform: [{ translateX: offset.get() }, { translateY: Math.abs(offset.get()) / 4 }],
  }));

  return (
    <Animated.Text allowFontScaling={false} style={[style, StyleSheet.absoluteFill, slide]}>
      {children}
    </Animated.Text>
  );
}
