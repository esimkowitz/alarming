import { Switch as RNSwitch } from 'react-native';

import { useAccentColor } from '../useAccentColor';
import { useColorScheme } from '../useColorScheme';
import type { SwitchProps } from './Switch';

export function Switch({ value, onValueChange, disabled }: SwitchProps) {
  const accentColor = useAccentColor();
  const colorScheme = useColorScheme() ?? 'light';
  const isDark = colorScheme === 'dark';

  // Dark mode: use iOS green for visibility (white accent doesn't work well)
  const onTrackColor = isDark ? '#34C759' : accentColor;
  const offTrackColor = isDark ? '#39393D' : undefined;

  return (
    <RNSwitch
      value={value}
      onValueChange={onValueChange}
      disabled={disabled}
      trackColor={{ false: offTrackColor, true: onTrackColor }}
    />
  );
}
