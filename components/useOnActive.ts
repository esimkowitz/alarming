import { useEffect, useEffectEvent } from 'react';
import { AppState } from 'react-native';

/** Calls the latest `callback` whenever the app becomes active. */
export function useOnActive(callback: () => void) {
  const becameActive = useEffectEvent(callback);

  useEffect(() => {
    const appState = AppState.addEventListener('change', (state) => {
      if (state === 'active') becameActive();
    });
    return () => appState.remove();
  }, []);
}
