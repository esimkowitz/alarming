import { Pressable, StyleSheet, Text } from 'react-native';

import { Fonts } from '@/constants/Fonts';

/** Its height, for a page that keeps its place without it */
export const TEXT_BUTTON_HEIGHT = 52;

interface TextButtonProps {
  title: string;
  color: string;
  onPress: () => void;
  /** In line with the text above it, not in the middle */
  isAtStart?: boolean;
  isDisabled?: boolean;
  /** It opens a website */
  isLink?: boolean;
}

/** The less important way on, below or beside the main button of a screen. */
export function TextButton({
  title,
  color,
  onPress,
  isAtStart = false,
  isDisabled = false,
  isLink = false,
}: TextButtonProps) {
  return (
    <Pressable
      style={({ pressed }) => [
        styles.button,
        !isAtStart && styles.centered,
        pressed && styles.pressed,
      ]}
      onPress={onPress}
      disabled={isDisabled}
      accessibilityRole={isLink ? 'link' : 'button'}
    >
      <Text style={[styles.title, { color }]} maxFontSizeMultiplier={1.6}>
        {title}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: TEXT_BUTTON_HEIGHT,
    justifyContent: 'center',
  },
  centered: {
    alignItems: 'center',
  },
  pressed: {
    opacity: 0.6,
  },
  title: {
    fontFamily: Fonts.bold,
    fontSize: 17,
  },
});
