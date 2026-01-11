import RNSlider from '@react-native-community/slider';

import type { SliderProps } from './Slider';

export function Slider({ value, onValueChange, min = 0, max = 1, steps, color }: SliderProps) {
  // Convert steps count to step increment (expo-ui uses count, community uses increment)
  const step = steps ? (max - min) / steps : undefined;

  return (
    <RNSlider
      value={value}
      onValueChange={onValueChange}
      minimumValue={min}
      maximumValue={max}
      step={step}
      minimumTrackTintColor={color}
    />
  );
}
