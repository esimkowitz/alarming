import { Pressable, StyleSheet, Text } from 'react-native';

import Colors from '@/constants/Colors';
import { displayText } from '@/constants/Fonts';
import { useColorScheme } from './useColorScheme';

interface BigButtonProps {
  title: string;
  onPress: () => void;
}

/** The one main button of a wake-up screen, easy to hit half asleep. */
export function BigButton({ title, onPress }: BigButtonProps) {
  const { wake } = Colors[useColorScheme()];

  return (
    <Pressable
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: wake.button },
        pressed && styles.pressed,
      ]}
      onPress={onPress}
      accessibilityRole="button"
    >
      <Text
        style={[styles.title, { color: wake.buttonText }]}
        maxFontSizeMultiplier={1.3}
        adjustsFontSizeToFit
        numberOfLines={1}
      >
        {title}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 76,
    borderRadius: 38,
    paddingHorizontal: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.8,
  },
  title: {
    ...displayText(27),
  },
});
