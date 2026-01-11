import { Switch as RNSwitch } from 'react-native';

import Colors from '@/constants/Colors';
import { useAccentColor } from '../useAccentColor';
import { useColorScheme } from '../useColorScheme';
import type { SwitchProps } from './Switch';

export function Switch({ value, onValueChange, disabled }: SwitchProps) {
  const colorScheme = useColorScheme() ?? 'light';
  const colors = Colors[colorScheme];
  const accentColor = useAccentColor();

  return (
    <RNSwitch
      value={value}
      onValueChange={onValueChange}
      disabled={disabled}
      trackColor={{ false: undefined, true: accentColor }}
      thumbColor={value ? colors.background : undefined}
    />
  );
}
