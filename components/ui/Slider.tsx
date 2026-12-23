import ExpoSlider from '@expo/ui/community/slider';

import Colors, { Brand } from '@/constants/Colors';
import { useColorScheme } from '../useColorScheme';

export type SliderProps = {
  value: number;
  onValueChange: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  accessibilityLabel: string;
};

export function Slider({
  value,
  onValueChange,
  min = 0,
  max = 1,
  step,
  accessibilityLabel,
}: SliderProps) {
  const colors = Colors[useColorScheme()];

  return (
    <ExpoSlider
      value={value}
      onValueChange={onValueChange}
      minimumValue={min}
      maximumValue={max}
      step={step}
      minimumTrackTintColor={Brand.red}
      maximumTrackTintColor={colors.unfilled}
      thumbTintColor={Brand.red}
      accessibilityLabel={accessibilityLabel}
    />
  );
}
