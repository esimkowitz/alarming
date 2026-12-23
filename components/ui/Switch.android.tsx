import { Host, Switch as ExpoSwitch } from '@expo/ui/jetpack-compose';

import type { SwitchProps } from './Switch';

export function Switch({ value, onValueChange, disabled }: SwitchProps) {
  // No colors: let it use the system's Material You accent color automatically
  return (
    <Host matchContents>
      <ExpoSwitch value={value} onCheckedChange={onValueChange} enabled={!disabled} />
    </Host>
  );
}
