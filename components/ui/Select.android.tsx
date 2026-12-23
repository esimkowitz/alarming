import { MaterialIcons } from '@expo/vector-icons';
import { useFocusEffect } from 'expo-router/react-navigation';
import { useRouter } from 'expo-router';
import { useCallback } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import Colors from '@/constants/Colors';
import { useOptionSelectionStore } from '@/lib/stores/optionSelection';
import { useColorScheme } from '../useColorScheme';
import type { SelectProps } from './Select';

export function Select({ value, onValueChange, options, title, label, fieldName }: SelectProps) {
  const router = useRouter();
  const colorScheme = useColorScheme() ?? 'light';
  const colors = Colors[colorScheme];

  const { fieldName: storeFieldName, selectedValue, clear } = useOptionSelectionStore();

  // Sync selection from store when returning from selection page
  // Only read if this Select's fieldName matches what's in the store
  useFocusEffect(
    useCallback(() => {
      if (selectedValue !== null && storeFieldName === fieldName) {
        onValueChange(selectedValue);
        clear();
      }
    }, [selectedValue, storeFieldName, fieldName, onValueChange, clear])
  );

  const selectedLabel = options.find((o) => o.value === value)?.label ?? value;

  function handlePress() {
    const params = new URLSearchParams({
      title: title ?? label,
      value: value,
      options: JSON.stringify(options),
      fieldName: fieldName,
    });
    router.push(`/alarm/select?${params.toString()}`);
  }

  return (
    <Pressable
      style={styles.row}
      onPress={handlePress}
      android_ripple={{ color: colors.separator }}
    >
      <Text style={[styles.label, { color: colors.text }]}>{label}</Text>
      <View style={styles.rowRight}>
        <Text style={[styles.value, { color: colors.secondaryText }]}>{selectedLabel}</Text>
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
  rowRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  value: {
    fontSize: 17,
  },
});
