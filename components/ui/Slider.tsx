import ExpoSlider from '@expo/ui/community/slider';

export type SliderProps = {
  value: number;
  onValueChange: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
};

export function Slider({ value, onValueChange, min = 0, max = 1, step }: SliderProps) {
  return (
    <ExpoSlider
      value={value}
      onValueChange={onValueChange}
      minimumValue={min}
      maximumValue={max}
      step={step}
    />
  );
}
