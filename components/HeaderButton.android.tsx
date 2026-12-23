import { Stack } from 'expo-router';
import { Pressable, StyleSheet, Text } from 'react-native';

import Colors from '@/constants/Colors';
import { Fonts } from '@/constants/Fonts';
import type { HeaderButtonProps } from './HeaderButton';
import { useColorScheme } from './useColorScheme';

export function HeaderButton({ title, onPress, disabled }: HeaderButtonProps) {
  const colors = Colors[useColorScheme()];
  // The arrow that Android puts there does the same
  if (title === 'Cancel') return null;

  return (
    <Stack.Screen
      options={{
        headerRight: () => (
          <Pressable
            style={({ pressed }) => [styles.button, (pressed || disabled) && styles.faded]}
            onPress={onPress}
            disabled={disabled}
            accessibilityRole="button"
          >
            <Text style={[styles.title, { color: colors.tint }]}>{title}</Text>
          </Pressable>
        ),
      }}
    />
  );
}

const styles = StyleSheet.create({
  button: {
    minWidth: 48,
    minHeight: 48,
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  faded: {
    opacity: 0.6,
  },
  title: {
    fontFamily: Fonts.bold,
    fontSize: 17,
  },
});
