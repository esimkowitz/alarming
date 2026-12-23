import { Host, Switch as ExpoSwitch } from '@expo/ui/jetpack-compose';

import type { SwitchProps } from './Switch';

export function Switch({ value, onValueChange }: SwitchProps) {
  // Without colors, so that it follows the wallpaper like the system's own switches
  return (
    <Host matchContents>
      <ExpoSwitch value={value} onCheckedChange={onValueChange} />
    </Host>
  );
}
