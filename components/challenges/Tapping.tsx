import * as Haptics from 'expo-haptics';
import { useEffect, useEffectEvent, useRef } from 'react';
import { AppState } from 'react-native';

import { closeTagSheet, readTag } from '@/lib/codes/readTag';
import { BigButton } from '../BigButton';
import { TagPage } from './TagPage';

export interface TappingProps {
  name: string;
  isFound: boolean;
  isRight: (value: string) => boolean;
  onFound: () => void;
  onWrong: () => void;
  onMissing: () => void;
  /** This phone can't read tags after all */
  onUnavailable: () => void;
  /** Android only: NFC stays off */
  onSums: () => void;
}

/** Apple's sheet covers the lower half of it. Once that is closed, the buttons are there. */
export function Tapping({
  name,
  isFound,
  isRight,
  onFound,
  onWrong,
  onMissing,
  onUnavailable,
}: TappingProps) {
  const isShown = useRef(true);
  const isOpen = useRef(false);
  const open = async () => {
    if (isOpen.current || isFound) return;
    isOpen.current = true;
    const result = await readTag({
      message: `Hold the top of your iPhone to the tag for ${name}.`,
      foundMessage: 'Found it!',
      check: (value) => {
        if (value && isRight(value)) return null;
        if (isShown.current) onWrong();
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(console.error);
        return `That’s a different tag. Look for ${name}.`;
      },
    });
    isOpen.current = false;
    // The alarm rang again meanwhile
    if (!isShown.current) return;
    if (result.status === 'found') onFound();
    else if (result.status === 'unavailable') onUnavailable();
  };

  // By itself the first time. iOS refuses while the app is still opening from the Lock Screen, and
  // closing the sheet makes the app active too, which must not open it again.
  const openFirst = useEffectEvent(() => void open());
  useEffect(() => {
    isShown.current = true;
    const becameActive = AppState.addEventListener('change', (state) => {
      if (state !== 'active') return;
      becameActive.remove();
      openFirst();
    });
    if (AppState.currentState === 'active') {
      becameActive.remove();
      openFirst();
    }
    return () => {
      isShown.current = false;
      becameActive.remove();
      if (isOpen.current) void closeTagSheet();
    };
  }, []);

  return (
    <TagPage name={name} isFound={isFound} onMissing={onMissing}>
      <BigButton title="Scan the tag" onPress={open} />
    </TagPage>
  );
}
