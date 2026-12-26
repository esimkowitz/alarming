import { getMotionStatus, requestMotion } from 'expo-alarm';
import { Linking } from 'react-native';

import { useMorningsStore } from '@/lib/stores';
import { useStatus } from './useStatus';

/** Whether the app may read the phone's motion. Null until that is known. */
export function useMotionAccess() {
  const [status, setStatus] = useStatus(getMotionStatus);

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
