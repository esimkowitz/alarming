import { Stack } from 'expo-router';
import { Pressable, StyleSheet, Text } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import Colors from '@/constants/Colors';
import { Fonts } from '@/constants/Fonts';
import type { HeaderButtonProps } from './HeaderButton';
import { useColorScheme } from './useColorScheme';

/**
 * Material asks for an X to close a page and a word to save it, where iPhone has a check. The X takes
 * the place of the arrow back. It also stands for Done, as there is nothing left to save then.
 */
export function HeaderButton({ title, onPress, disabled }: HeaderButtonProps) {
  const colors = Colors[useColorScheme()];
  const closes = title === 'Cancel' || title === 'Done';

  const button = () => (
    <Pressable
      style={({ pressed }) => [
        styles.button,
        closes ? styles.left : styles.right,
        (pressed || disabled) && styles.faded,
      ]}
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={title}
    >
      {title === 'Save' ? (
        <Text style={[styles.word, { color: colors.tint }]}>{title}</Text>
      ) : (
        <Svg width={26} height={26} viewBox="0 0 24 24">
          <Path
            d={closes ? 'M6 6l12 12M18 6L6 18' : 'M12 4v16M4 12h16'}
            stroke={closes ? colors.text : colors.tint}
            strokeWidth={closes ? 2.4 : 3}
            strokeLinecap="round"
          />
        </Svg>
      )}
    </Pressable>
  );

  return <Stack.Screen options={closes ? { headerLeft: button } : { headerRight: button }} />;
}

const styles = StyleSheet.create({
  button: {
    minWidth: 48,
    height: 48,
    justifyContent: 'center',
  },
  left: {
    alignItems: 'flex-start',
  },
  right: {
    alignItems: 'flex-end',
  },
  faded: {
    opacity: 0.6,
  },
  word: {
    fontFamily: Fonts.bold,
    fontSize: 17,
  },
});
