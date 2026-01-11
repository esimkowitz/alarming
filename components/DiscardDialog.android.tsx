import { Text } from 'react-native';
import { Button, Dialog, Portal } from 'react-native-paper';

import Colors from '@/constants/Colors';
import { useColorScheme } from './useColorScheme';
import type { DiscardDialogProps } from './DiscardDialog';

export function DiscardDialog({ visible, onDismiss, onConfirm }: DiscardDialogProps) {
  const colorScheme = useColorScheme() ?? 'light';
  const colors = Colors[colorScheme];

  return (
    <Portal>
      <Dialog visible={visible} onDismiss={onDismiss}>
        <Dialog.Title>Discard changes?</Dialog.Title>
        <Dialog.Content>
          <Text style={{ color: colors.text }}>
            You have unsaved changes. Are you sure you want to discard them?
          </Text>
        </Dialog.Content>
        <Dialog.Actions>
          <Button onPress={onDismiss}>Cancel</Button>
          <Button onPress={onConfirm} textColor={colors.destructive}>
            Discard
          </Button>
        </Dialog.Actions>
      </Dialog>
    </Portal>
  );
}
