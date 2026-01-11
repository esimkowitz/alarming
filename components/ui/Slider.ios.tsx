import { Slider as ExpoSlider } from '@expo/ui/swift-ui';

import type { SliderProps } from './Slider';

export function Slider({ value, onValueChange, min = 0, max = 1, steps, color }: SliderProps) {
  // Don't pass color unless explicitly provided - let iOS use system tint color
  return (
    <ExpoSlider
      value={value}
      onValueChange={onValueChange}
      min={min}
      max={max}
      steps={steps}
      color={color}
    />
  );
}
