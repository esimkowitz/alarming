import { useIsFocused } from 'expo-router';
import { useEffect, useEffectEvent } from 'react';
import { BackHandler } from 'react-native';

/** What Android's back button or gesture does on this page, while no other page covers it. */
export function useAndroidBack(onBack: () => void): void {
  const isFocused = useIsFocused();
  const goBack = useEffectEvent(onBack);

  useEffect(() => {
    if (!isFocused) return;
    const back = BackHandler.addEventListener('hardwareBackPress', () => {
      goBack();
      return true;
    });
    return () => back.remove();
  }, [isFocused]);
}
