import { Host, TimePickerDialog } from '@expo/ui/jetpack-compose';
import { useWindowDimensions } from 'react-native';

import type { TimePickerProps } from './TimePicker';

/** Material's dialog gets no wider than this */
const WIDEST = 560;

/** A dialog that is open for as long as this is shown. */
export function TimePicker({ initialDate, onDateSelected, onDismiss }: TimePickerProps) {
  const { width } = useWindowDimensions();

  return (
    <Host>
      <TimePickerDialog
        initialDate={initialDate}
        // The button for typing a time stretches the dialog to its widest, with the clock at its left.
        // On a phone that is the clock's own width, but not on a tablet or an unfolded phone.
        showVariantToggle={width < WIDEST}
        onDateSelected={onDateSelected}
        onDismissRequest={() => onDismiss?.()}
      />
    </Host>
  );
}
