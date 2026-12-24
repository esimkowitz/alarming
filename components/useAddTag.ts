import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import { useRef } from 'react';
import { Alert } from 'react-native';

import { readTag } from '@/lib/codes/readTag';
import { useTargetsStore } from '@/lib/stores';
import { useNewCodeStore } from '@/lib/stores/newCode';

/** Reads a new tag, then asks for its name. Apple's sheet is all there is to see until then. */
export function useAddTag() {
  const router = useRouter();
  const isReading = useRef(false);

  return async () => {
    if (isReading.current) return;
    isReading.current = true;
    const result = await readTag({
      message: 'Hold the top of your iPhone to the tag.',
      foundMessage: 'Got it. Now give it a name.',
      check: (value) => {
        if (!value) return 'This can’t be used, as its number changes every time. Try a sticker.';
        const same = useTargetsStore
          .getState()
          .targets.find((code) => code.type === 'nfc' && code.value === value);
        return same ? `You have this one already. It’s called ${same.name}.` : null;
      },
    });
    isReading.current = false;

    if (result.status === 'found') {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(console.error);
      useNewCodeStore.setState({ code: { type: 'nfc', value: result.value } });
      router.push({ pathname: '/code/name', params: { from: 'tag' } });
    } else if (result.status === 'unavailable') {
      Alert.alert(
        'This device can’t read tags',
        'Use a code instead, which only needs the camera.'
      );
    }
  };
}
