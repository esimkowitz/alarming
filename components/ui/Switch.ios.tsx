import { Switch as RNSwitch } from 'react-native';

import { useAccentColor } from '../useAccentColor';
import type { SwitchProps } from './Switch';

export function Switch({ value, onValueChange, disabled }: SwitchProps) {
  const accentColor = useAccentColor();

  return (
    <RNSwitch
      value={value}
      onValueChange={onValueChange}
      disabled={disabled}
      trackColor={{ false: undefined, true: accentColor }}
    />
  );
}
