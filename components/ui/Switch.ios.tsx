import { Switch as RNSwitch } from 'react-native';

import { Brand } from '@/constants/Colors';
import type { SwitchProps } from './Switch';

export function Switch({ value, onValueChange, disabled, accessibilityLabel }: SwitchProps) {
  return (
    <RNSwitch
      value={value}
      onValueChange={onValueChange}
      disabled={disabled}
      trackColor={{ true: Brand.red }}
      accessibilityLabel={accessibilityLabel}
    />
  );
}
