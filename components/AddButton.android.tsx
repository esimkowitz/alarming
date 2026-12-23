import { StyleSheet } from 'react-native';
import { FAB } from 'react-native-paper';

import { Brand } from '@/constants/Colors';
import type { AddButtonProps } from './AddButton';

export function AddButton({ onPress }: AddButtonProps) {
  return (
    <FAB
      icon="plus"
      color="#fff"
      style={styles.button}
      onPress={onPress}
      accessibilityLabel="Add an alarm"
    />
  );
}

const styles = StyleSheet.create({
  button: {
    position: 'absolute',
    right: 16,
    bottom: 16,
    backgroundColor: Brand.red,
  },
});
