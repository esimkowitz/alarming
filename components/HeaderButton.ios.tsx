import { Stack } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Brand } from '@/constants/Colors';
import type { HeaderButtonProps } from './HeaderButton';

const ICONS = { Cancel: 'xmark', Save: 'checkmark', Done: 'checkmark', Add: 'plus' } as const;

/** Words where there is room, and a symbol in the narrow column of an iPhone Duo. */
export function HeaderButton({ title, onPress, disabled }: HeaderButtonProps) {
  const hasSideColumn = useSafeAreaInsets().right > 0;
  const isMain = title !== 'Cancel';

  return (
    <Stack.Toolbar placement={isMain ? 'right' : 'left'}>
      <Stack.Toolbar.Button
        icon={hasSideColumn ? ICONS[title] : undefined}
        variant={isMain ? (hasSideColumn ? 'prominent' : 'done') : undefined}
        tintColor={isMain ? (hasSideColumn ? Brand.red : Brand.deepRed) : undefined}
        onPress={onPress}
        disabled={disabled}
        accessibilityLabel={title}
      >
        {title}
      </Stack.Toolbar.Button>
    </Stack.Toolbar>
  );
}
