import ExpoSlider from '@expo/ui/community/slider';

import Colors, { Brand } from '@/constants/Colors';
import { useColorScheme } from '../useColorScheme';

export type SliderProps = {
  value: number;
  onValueChange: (value: number) => void;
  min: number;
  step?: number;
  accessibilityLabel: string;
};

export function Slider({ value, onValueChange, min, step, accessibilityLabel }: SliderProps) {
  const colors = Colors[useColorScheme()];

  return (
    <ExpoSlider
      value={value}
      onValueChange={onValueChange}
      minimumValue={min}
      maximumValue={1}
      step={step}
      minimumTrackTintColor={Brand.red}
      maximumTrackTintColor={colors.unfilled}
      thumbTintColor={Brand.red}
      accessibilityLabel={accessibilityLabel}
    />
  );
}
