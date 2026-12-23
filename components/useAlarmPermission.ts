import { getAuthorizationStatus, requestAuthorization, type AuthorizationStatus } from 'expo-alarm';
import { useEffect, useState } from 'react';
import { AppState, Linking } from 'react-native';
import { askForPermission } from '@/lib/scheduling';

/** Whether alarms may ring. Looks again when the user comes back from the system's settings. */
export function useAlarmPermission() {
  const [status, setStatus] = useState<AuthorizationStatus | null>(null);

  useEffect(() => {
    const check = () => void getAuthorizationStatus().then(setStatus).catch(console.error);
    check();
    const appState = AppState.addEventListener('change', (state) => {
      if (state === 'active') check();
    });
    return () => appState.remove();
  }, []);

  /** The system asks only once. After that, only its settings can change it. */
  const change = () => {
    if (status === 'notDetermined') requestAuthorization().then(setStatus).catch(console.error);
    else if (status === 'denied') askForPermission('Your alarms can’t ring', '.');
    else Linking.openSettings().catch(console.error);
  };

  return { status, change };
}
