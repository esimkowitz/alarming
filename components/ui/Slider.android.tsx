import CommunitySlider from '@react-native-community/slider';
import { View, StyleSheet } from 'react-native';
import { useTheme } from 'react-native-paper';
import type { SliderProps } from './Slider';

export function Slider({
  value,
  onValueChange,
  min = 0,
  max = 1,
  steps,
  color,
}: SliderProps) {
  const theme = useTheme();
  const step = steps && steps > 0 ? (max - min) / steps : 0;

  // Use provided color or fall back to MD3 primary color
  const trackColor = color ?? theme.colors.primary;

  return (
    <View style={styles.container}>
      <CommunitySlider
        value={value}
        onValueChange={onValueChange}
        minimumValue={min}
        maximumValue={max}
        step={step}
        minimumTrackTintColor={trackColor}
        thumbTintColor={trackColor}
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
