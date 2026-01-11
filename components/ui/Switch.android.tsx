import { Switch as ExpoSwitch } from '@expo/ui/jetpack-compose';

import type { SwitchProps } from './Switch';

export function Switch({ value, onValueChange }: SwitchProps) {
  // Don't pass color - let it use the system's Material You accent color automatically
  return <ExpoSwitch value={value} onValueChange={onValueChange} variant="switch" />;
}
