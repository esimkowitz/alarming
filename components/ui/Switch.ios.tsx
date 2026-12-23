import { Switch as RNSwitch } from 'react-native';

import { Brand } from '@/constants/Colors';
import type { SwitchProps } from './Switch';

export function Switch({ value, onValueChange, accessibilityLabel }: SwitchProps) {
  return (
    <RNSwitch
      value={value}
      onValueChange={onValueChange}
      trackColor={{ true: Brand.red }}
      accessibilityLabel={accessibilityLabel}
    />
  );
}
