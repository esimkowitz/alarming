import { Switch as PaperSwitch } from 'react-native-paper';

import type { SwitchProps } from './Switch';

export function Switch({ value, onValueChange, disabled }: SwitchProps) {
  return (
    <PaperSwitch
      value={value}
      onValueChange={onValueChange}
      disabled={disabled}
    />
  );
}
