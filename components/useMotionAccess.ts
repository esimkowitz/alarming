import { getMotionStatus, requestMotion, type MotionStatus } from 'expo-alarm';
import { useEffect, useState } from 'react';
import { AppState, Linking } from 'react-native';

import { useMorningsStore } from '@/lib/stores';

/** Whether the app may read the phone's motion. Null until that is known. */
export function useMotionAccess() {
  const [status, setStatus] = useState<MotionStatus | null>(null);

  // It can be changed in the system's settings
  useEffect(() => {
    const check = () => void getMotionStatus().then(setStatus).catch(console.error);
    check();
    const appState = AppState.addEventListener('change', (state) => {
      if (state === 'active') check();
    });
    return () => appState.remove();
  }, []);

  const ask = async () => {
    setStatus(await requestMotion());
    // The phone also remembers the last mornings
    await useMorningsStore.getState().importMotion();
  };

  return {
    status,
    ask: () => void ask().catch(console.error),
    openSettings: () => void Linking.openSettings().catch(console.error),
  };
}
