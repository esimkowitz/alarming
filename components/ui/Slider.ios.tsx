import CommunitySlider from '@react-native-community/slider';
import { View, StyleSheet } from 'react-native';
import type { SliderProps } from './Slider';

// iOS default tint color (system blue)
const DEFAULT_TINT_COLOR = '#007AFF';

export function Slider({
  value,
  onValueChange,
  min = 0,
  max = 1,
  steps,
  color,
}: SliderProps) {
  const step = steps && steps > 0 ? (max - min) / steps : 0;
  const trackColor = color ?? DEFAULT_TINT_COLOR;

  return (
    <View style={styles.container}>
      <CommunitySlider
        value={value}
        onValueChange={onValueChange}
        minimumValue={min}
        maximumValue={max}
        step={step}
        minimumTrackTintColor={trackColor}
        style={styles.slider}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    minHeight: 44,
    justifyContent: 'center',
  },
  slider: {
    flex: 1,
  },
});
