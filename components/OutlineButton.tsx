import { Pressable, StyleSheet, Text } from 'react-native';

import Colors from '@/constants/Colors';
import { Fonts } from '@/constants/Fonts';
import { useColorScheme } from './useColorScheme';

interface OutlineButtonProps {
  title: string;
  onPress: () => void;
}

/** Goes with a BigButton, for what is done less often. */
export function OutlineButton({ title, onPress }: OutlineButtonProps) {
  const colors = Colors[useColorScheme()];

  return (
    <Pressable
      style={({ pressed }) => [
        styles.button,
        { borderColor: colors.text },
        pressed && styles.pressed,
      ]}
      onPress={onPress}
      accessibilityRole="button"
    >
      <Text style={[styles.title, { color: colors.text }]} maxFontSizeMultiplier={1.6}>
        {title}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 56,
    borderRadius: 28,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.6,
  },
  title: {
    fontFamily: Fonts.bold,
    fontSize: 19,
  },
});
