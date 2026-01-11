import { MaterialIcons } from '@expo/vector-icons';
import { ActionSheetIOS, Pressable, StyleSheet, Text, View } from 'react-native';

import Colors from '@/constants/Colors';
import { useColorScheme } from '../useColorScheme';
import type { SelectProps } from './Select';

export function Select({
  value,
  onValueChange,
  options,
  title,
  label,
}: SelectProps) {
  const colorScheme = useColorScheme() ?? 'light';
  const colors = Colors[colorScheme];

  const selectedOption = options.find((o) => o.value === value);
  const displayValue = selectedOption?.label ?? value;

  const handlePress = () => {
    const optionLabels = options.map((o) => o.label);
    const cancelIndex = options.length;

    ActionSheetIOS.showActionSheetWithOptions(
      {
        options: [...optionLabels, 'Cancel'],
        cancelButtonIndex: cancelIndex,
        title,
      },
      (buttonIndex) => {
        if (buttonIndex !== cancelIndex && options[buttonIndex]) {
          onValueChange(options[buttonIndex].value);
        }
      }
    );
  };

  return (
    <Pressable style={styles.row} onPress={handlePress}>
      <Text style={[styles.label, { color: colors.text }]}>{label}</Text>
      <View style={styles.right}>
        <Text style={[styles.value, { color: colors.secondaryText }]}>
          {displayValue}
        </Text>
        <MaterialIcons name="chevron-right" size={20} color={colors.secondaryText} />
      </View>
    </Pressable>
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
  right: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  value: {
    fontSize: 17,
  },
});
