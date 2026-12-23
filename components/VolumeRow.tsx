import { Platform, StyleSheet, Text, View } from 'react-native';

import Colors from '@/constants/Colors';
import { Fonts } from '@/constants/Fonts';
import { MIN_VOLUME } from '@/lib/utils/volume';
import { SettingRow } from './SettingRow';
import { Slider } from './ui';
import { useColorScheme } from './useColorScheme';

interface VolumeRowProps {
  volume: number;
  onChange: (volume: number) => void;
}

export function VolumeRow({ volume, onChange }: VolumeRowProps) {
  const colors = Colors[useColorScheme()];

  return (
    <SettingRow label="Volume">
      <View style={styles.slider}>
        <Slider
          value={volume}
          min={MIN_VOLUME}
          // Android draws a dot for every step. The value is rounded below either way.
          step={Platform.OS === 'ios' ? 0.05 : undefined}
          onValueChange={(value) => onChange(Math.round(value * 20) / 20)}
          accessibilityLabel="Volume"
        />
      </View>
      {/* Wide enough for 100%, so that the slider keeps its length */}
      <Text style={[styles.percent, { color: colors.text }]}>{Math.round(volume * 100)}%</Text>
    </SettingRow>
  );
}

const styles = StyleSheet.create({
  slider: {
    flex: 1,
    // With very large text it moves to a line of its own, and stays long enough to use
    minWidth: 140,
  },
  percent: {
    minWidth: 46,
    marginLeft: 'auto',
    fontFamily: Fonts.bold,
    fontSize: 17,
    fontVariant: ['tabular-nums'],
    textAlign: 'right',
  },
});
