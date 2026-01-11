import DateTimePicker, { DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { useState } from 'react';
import { Platform, View, StyleSheet } from 'react-native';

export type DatePickerProps = {
  initialDate: string;
  onDateSelected: (date: Date) => void;
  variant?: 'wheel' | 'compact' | 'graphical';
};

const variantToDisplay = {
  wheel: 'spinner',
  compact: 'compact',
  graphical: 'inline',
} as const;

export function DatePicker({ initialDate, onDateSelected, variant = 'wheel' }: DatePickerProps) {
  const [date, setDate] = useState(new Date(initialDate));

  const handleChange = (event: DateTimePickerEvent, selectedDate?: Date) => {
    if (selectedDate) {
      setDate(selectedDate);
      onDateSelected(selectedDate);
    }
  };

  return (
    <View style={styles.container}>
      <DateTimePicker
        value={date}
        mode="date"
        display={Platform.OS === 'ios' ? variantToDisplay[variant] : 'default'}
        onChange={handleChange}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    minHeight: Platform.OS === 'ios' ? 180 : undefined,
  },
});
