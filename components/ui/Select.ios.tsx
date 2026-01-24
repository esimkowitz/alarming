import { Host, Picker } from '@expo/ui/swift-ui';
import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import Colors from '@/constants/Colors';
import { useColorScheme } from '../useColorScheme';
import type { SelectProps } from './Select';

export function Select({ value, onValueChange, options, label, pickerWidth }: SelectProps) {
  const colorScheme = useColorScheme() ?? 'light';
  const colors = Colors[colorScheme];
  const [ready, setReady] = useState(false);

  // Delay render to fix @expo/ui Host initial layout bug
  useEffect(() => {
    const timer = setTimeout(() => setReady(true), 100);
    return () => clearTimeout(timer);
  }, []);

  const selectedIndex = options.findIndex((o) => o.value === value);

  return (
    <View style={styles.row}>
      <Text style={[styles.label, { color: colors.text, flexShrink: 1 }]} numberOfLines={1}>
        {label}
      </Text>
      {/* Fixed width + delayed render workaround for @expo/ui Host layout bug */}
      {ready ? (
        <Host
          style={{ width: pickerWidth, height: 34, marginRight: -16 }}
          colorScheme={colorScheme}
          matchContents={!pickerWidth}
        >
          <Picker
            options={options.map((o) => o.label)}
            selectedIndex={selectedIndex >= 0 ? selectedIndex : 0}
            onOptionSelected={(e) => {
              const opt = options[e.nativeEvent.index];
              if (opt) onValueChange(opt.value);
            }}
            variant="menu"
          />
        </Host>
      ) : (
        <View style={{ width: pickerWidth, height: 34, marginRight: -16 }} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    minHeight: 44,
  },
  label: {
    fontSize: 17,
  },
});
