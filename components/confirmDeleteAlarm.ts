import { ActionSheetIOS, Alert, Platform } from 'react-native';

import { type Alarm, nameOf } from '@/lib/types';
import { formatTime } from '@/lib/utils/time';

/** Ask before an alarm is deleted from the list: an action sheet on iPhone, a dialog on Android. */
export function confirmDeleteAlarm(alarm: Alarm, onDelete: () => void, onCancel?: () => void) {
  const title = 'Delete this alarm?';
  const message = `${formatTime(alarm.hour, alarm.minute)}, ${nameOf(alarm)}`;

  if (Platform.OS === 'ios') {
    ActionSheetIOS.showActionSheetWithOptions(
      {
        title,
        message,
        options: ['Cancel', 'Delete Alarm'],
        cancelButtonIndex: 0,
        destructiveButtonIndex: 1,
      },
      (index) => (index === 1 ? onDelete() : onCancel?.())
    );
    return;
  }

  Alert.alert(
    title,
    message,
    [
      { text: 'Cancel', style: 'cancel', onPress: onCancel },
      { text: 'Delete', style: 'destructive', onPress: onDelete },
    ],
    // Back and a touch outside also close it
    { cancelable: true, onDismiss: onCancel }
  );
}
