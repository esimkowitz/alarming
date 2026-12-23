import { Pressable, StyleSheet, Text } from 'react-native';

import Colors from '@/constants/Colors';
import { Fonts } from '@/constants/Fonts';
import { useColorScheme } from './useColorScheme';

interface DeleteRowProps {
  title: string;
  onPress: () => void;
}

/** The last line of a list of settings */
export function DeleteRow({ title, onPress }: DeleteRowProps) {
  const colors = Colors[useColorScheme()];

  return (
    <Pressable
      style={({ pressed }) => [
        styles.row,
        { borderTopColor: colors.separator },
        pressed && styles.pressed,
      ]}
      onPress={onPress}
      accessibilityRole="button"
    >
      <Text style={[styles.title, { color: colors.destructive }]}>{title}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: 50,
    justifyContent: 'center',
    borderTopWidth: 2,
  },
  pressed: {
    opacity: 0.6,
  },
  title: {
    fontFamily: Fonts.bold,
    fontSize: 17,
  },
});
