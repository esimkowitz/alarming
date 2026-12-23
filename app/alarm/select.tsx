import { useHeaderHeight } from 'expo-router/react-navigation';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { useAccentColor } from '@/components/useAccentColor';
import { useColorScheme } from '@/components/useColorScheme';
import { Icon } from '@/components/ui/Icon';
import Colors from '@/constants/Colors';
import { isIOS26OrLater } from '@/lib/ios';
import { useOptionSelectionStore } from '@/lib/stores/optionSelection';
import type { SelectOption } from '@/components/ui';

export default function SelectScreen() {
  const router = useRouter();
  const colorScheme = useColorScheme() ?? 'light';
  const colors = Colors[colorScheme];
  const accentColor = useAccentColor();
  const headerHeight = useHeaderHeight();
  const isIOS26 = Platform.OS === 'ios' && isIOS26OrLater();

  const {
    title,
    value,
    options: optionsJson,
    fieldName,
  } = useLocalSearchParams<{
    title: string;
    value: string;
    options: string;
    fieldName: string;
  }>();

  const { setSelection } = useOptionSelectionStore();

  // Parse options from URL params
  const options: SelectOption[] = optionsJson ? JSON.parse(optionsJson) : [];

  function handleSelect(selectedValue: string) {
    if (fieldName) {
      setSelection(fieldName, selectedValue);
    }
    router.back();
  }

  // iOS 26 uses transparent background for Liquid Glass effect
  const backgroundColor = isIOS26 ? 'transparent' : colors.background;

  return (
    <>
      <Stack.Screen options={{ title: title ?? 'Select' }} />
      <View style={[styles.container, { backgroundColor }]}>
        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={[
            styles.contentContainer,
            Platform.OS === 'ios' && { paddingTop: headerHeight + 16 },
          ]}
        >
          <View style={[styles.listContainer, { backgroundColor: colors.card }]}>
            {options.map((option, index) => {
              const isSelected = value === option.value;

              return (
                <View key={option.value}>
                  {index > 0 && (
                    <View style={[styles.divider, { backgroundColor: colors.separator }]} />
                  )}
                  <Pressable style={styles.row} onPress={() => handleSelect(option.value)}>
                    <View style={styles.checkContainer}>
                      {isSelected && <Icon name="check" size={20} color={accentColor} />}
                    </View>
                    <Text style={[styles.label, { color: colors.text }]}>{option.label}</Text>
                  </Pressable>
                </View>
              );
            })}
          </View>
        </ScrollView>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  contentContainer: {
    paddingVertical: 16,
    paddingHorizontal: 16,
  },
  listContainer: {
    borderRadius: 10,
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    minHeight: 44,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    marginLeft: 52,
  },
  checkContainer: {
    width: 24,
    height: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  label: {
    flex: 1,
    fontSize: 17,
  },
});
