import { Switch as RNSwitch } from 'react-native';

import { useAccentColor } from '../useAccentColor';
import { useColorScheme } from '../useColorScheme';
import type { SwitchProps } from './Switch';

export function Switch({ value, onValueChange, disabled }: SwitchProps) {
  const accentColor = useAccentColor();
  const colorScheme = useColorScheme() ?? 'light';

  // In dark mode with white track, use black thumb for contrast
  const thumbColor = colorScheme === 'dark' ? '#000' : undefined;

  return (
    <RNSwitch
      value={value}
      onValueChange={onValueChange}
      disabled={disabled}
      trackColor={{ false: undefined, true: accentColor }}
      thumbColor={thumbColor}
    />
  );
}
