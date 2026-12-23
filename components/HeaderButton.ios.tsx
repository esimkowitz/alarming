import { Stack } from 'expo-router';

import { Brand } from '@/constants/Colors';
import type { HeaderButtonProps } from './HeaderButton';

const ICONS = { Cancel: 'xmark', Save: 'checkmark', Done: 'checkmark', Add: 'plus' } as const;

/** Symbols, as they also fit in the narrow column of an iPhone Duo. */
export function HeaderButton({ title, onPress, disabled }: HeaderButtonProps) {
  const isMain = title !== 'Cancel';

  return (
    <Stack.Toolbar placement={isMain ? 'right' : 'left'}>
      <Stack.Toolbar.Button
        icon={ICONS[title]}
        variant={isMain ? 'prominent' : undefined}
        // Only adding something is as bright as the add button. A bright check looks like a warning.
        tintColor={isMain ? (title === 'Add' ? Brand.red : Brand.deepRed) : undefined}
        onPress={onPress}
        disabled={disabled}
        accessibilityLabel={title}
      />
    </Stack.Toolbar>
  );
}
