import { FAB as PaperFAB } from 'react-native-paper';
import type { FABProps } from './FAB';

export function FAB({ icon, style, onPress, accessibilityLabel }: FABProps) {
  return (
    <PaperFAB
      icon={icon}
      style={style}
      onPress={onPress}
      accessibilityLabel={accessibilityLabel}
    />
  );
}
