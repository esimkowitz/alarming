import { DateTimePicker } from '@expo/ui/community/datetime-picker';
import { useState } from 'react';
import { Platform, StyleSheet } from 'react-native';

export type TimePickerProps = {
  initialDate: string;
  onDateSelected: (date: Date) => void;
  /** Android only: the dialog was closed without choosing a time */
  onDismiss?: () => void;
};

export function TimePicker({ initialDate, onDateSelected, onDismiss }: TimePickerProps) {
  const [date, setDate] = useState(new Date(initialDate));

  return (
    <DateTimePicker
      style={styles.picker}
      value={date}
      mode="time"
      display={Platform.OS === 'ios' ? 'spinner' : 'default'}
      onValueChange={(_event, selectedDate) => {
        setDate(selectedDate);
        onDateSelected(selectedDate);
      }}
      onDismiss={onDismiss}
    />
  );
}

const styles = StyleSheet.create({
  picker: {
    minHeight: Platform.OS === 'ios' ? 180 : undefined,
  },
});
