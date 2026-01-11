export type SliderProps = {
  value: number;
  onValueChange: (value: number) => void;
  min?: number;
  max?: number;
  steps?: number;
  color?: string;
};

// Platform-specific implementations in Slider.ios.tsx and Slider.android.tsx
export declare function Slider(props: SliderProps): React.ReactElement;
