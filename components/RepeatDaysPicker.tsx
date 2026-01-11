import { Pressable, StyleSheet, Text, View } from 'react-native';
import Colors from '@/constants/Colors';
import { useColorScheme } from './useColorScheme';
import { useAccentColor } from './useAccentColor';

interface RepeatDaysPickerProps {
  selectedDays: number[];
  onDaysChange: (days: number[]) => void;
}

const DAYS = [
  { index: 0, short: 'S', label: 'Sunday' },
  { index: 1, short: 'M', label: 'Monday' },
  { index: 2, short: 'T', label: 'Tuesday' },
  { index: 3, short: 'W', label: 'Wednesday' },
  { index: 4, short: 'T', label: 'Thursday' },
  { index: 5, short: 'F', label: 'Friday' },
  { index: 6, short: 'S', label: 'Saturday' },
];

export function RepeatDaysPicker({ selectedDays, onDaysChange }: RepeatDaysPickerProps) {
  const colorScheme = useColorScheme() ?? 'light';
  const colors = Colors[colorScheme];
  const accentColor = useAccentColor();

  const toggleDay = (dayIndex: number) => {
    if (selectedDays.includes(dayIndex)) {
      onDaysChange(selectedDays.filter((d) => d !== dayIndex));
    } else {
      onDaysChange([...selectedDays, dayIndex].sort((a, b) => a - b));
    }
  };

  return (
    <View style={styles.container}>
      {DAYS.map((day) => {
        const isSelected = selectedDays.includes(day.index);
        return (
          <Pressable
            key={day.index}
            style={[
              styles.dayButton,
              {
                backgroundColor: isSelected ? accentColor : 'transparent',
                borderColor: isSelected ? accentColor : colors.separator,
              },
            ]}
            onPress={() => toggleDay(day.index)}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: isSelected }}
            accessibilityLabel={day.label}
          >
            <Text
              style={[
                styles.dayText,
                {
                  color: isSelected ? colors.background : colors.text,
                },
              ]}
            >
              {day.short}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
  },
  dayButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayText: {
    fontSize: 15,
    fontWeight: '600',
  },
});
