import { Slider as ExpoSlider } from '@expo/ui/jetpack-compose';
import { View, StyleSheet } from 'react-native';

import type { SliderProps } from './Slider';

export function Slider({ value, onValueChange, min = 0, max = 1, steps, color }: SliderProps) {
  // Don't pass color unless explicitly provided - let Android use Material You accent
  // Hide the stop indicator (tick marks) by making them transparent
  return (
    <View style={styles.container}>
      <ExpoSlider
        value={value}
        onValueChange={onValueChange}
        min={min}
        max={max}
        steps={steps}
        color={color}
        elementColors={{
          activeTickColor: 'transparent',
          inactiveTickColor: 'transparent',
        }}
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
