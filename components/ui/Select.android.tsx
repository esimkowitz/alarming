import { StyleSheet, Text, View } from 'react-native';
import { Dropdown } from 'react-native-paper-dropdown';

import Colors from '@/constants/Colors';
import { useColorScheme } from '../useColorScheme';
import type { SelectProps } from './Select';

export function Select({ value, onValueChange, options, label }: SelectProps) {
  const colorScheme = useColorScheme() ?? 'light';
  const colors = Colors[colorScheme];

  return (
    <View style={styles.row}>
      <Text style={[styles.label, { color: colors.text }]}>{label}</Text>
      <View style={styles.dropdownContainer}>
        <Dropdown
          mode="outlined"
          hideMenuHeader
          value={value}
          onSelect={(selectedValue) => {
            if (selectedValue) {
              onValueChange(selectedValue);
            }
          }}
          options={options}
          menuContentStyle={{ backgroundColor: colors.card }}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 8,
    minHeight: 44,
  },
  label: {
    fontSize: 17,
    flex: 1,
  },
  dropdownContainer: {
    minWidth: 150,
  },
});
