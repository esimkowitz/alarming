import { Host, Switch as ExpoSwitch } from '@expo/ui/jetpack-compose';
import { semantics } from '@expo/ui/jetpack-compose/modifiers';

import type { SwitchProps } from './Switch';

export function Switch({ value, onValueChange, accessibilityLabel }: SwitchProps) {
  // Without colors, so that it follows the wallpaper like the system's own switches
  return (
    <Host matchContents>
      <ExpoSwitch
        value={value}
        onCheckedChange={onValueChange}
        modifiers={[semantics({ contentDescription: accessibilityLabel })]}
      />
    </Host>
  );
}
