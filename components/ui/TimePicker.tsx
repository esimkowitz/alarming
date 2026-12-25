import { DateTimePicker } from '@expo/ui/community/datetime-picker';
import { useState } from 'react';
import { StyleSheet } from 'react-native';

export type TimePickerProps = {
  initialDate: string;
  onDateSelected: (date: Date) => void;
  /** Android only: the dialog was closed without choosing a time */
  onDismiss?: () => void;
};

/** Apple's wheel. Android has a dialog of its own. */
export function TimePicker({ initialDate, onDateSelected }: TimePickerProps) {
  const [date, setDate] = useState(new Date(initialDate));

  return (
    <DateTimePicker
      style={styles.picker}
      value={date}
      mode="time"
      display="spinner"
      onValueChange={(_event, selectedDate) => {
        setDate(selectedDate);
        onDateSelected(selectedDate);
      }}
    />
  );
}

const styles = StyleSheet.create({
  picker: {
    minHeight: 180,
  },
});
