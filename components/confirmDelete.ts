import { Alert } from 'react-native';

/** Ask in a dialog before something is deleted. */
export function confirmDelete(title: string, onDelete: () => void, message?: string) {
  Alert.alert(title, message, [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Delete', style: 'destructive', onPress: onDelete },
  ]);
}
