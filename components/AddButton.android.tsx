import { Pressable, StyleSheet } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { Brand } from '@/constants/Colors';
import type { AddButtonProps } from './AddButton';

/** Material's floating action button. */
export function AddButton({ onPress }: AddButtonProps) {
  return (
    <Pressable
      style={styles.button}
      onPress={onPress}
      android_ripple={{ color: 'rgba(255, 255, 255, 0.3)' }}
      accessibilityRole="button"
      accessibilityLabel="Add an alarm"
    >
      <Svg width={24} height={24} viewBox="0 0 24 24">
        <Path d="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6z" fill="#fff" />
      </Svg>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    position: 'absolute',
    right: 16,
    bottom: 16,
    width: 56,
    height: 56,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Brand.red,
    elevation: 3,
  },
});
