import DateTimePicker, { DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { useState } from 'react';
import { Platform, View, StyleSheet } from 'react-native';

export type TimePickerProps = {
  initialDate: string;
  onDateSelected: (date: Date) => void;
};

export function TimePicker({ initialDate, onDateSelected }: TimePickerProps) {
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
        mode="time"
        display={Platform.OS === 'ios' ? 'spinner' : 'default'}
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
