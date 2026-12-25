import {
  getAuthorizationStatus,
  getScreenAccess,
  openScreenSettings,
  requestAuthorization,
  type AuthorizationStatus,
  type ScreenAccess,
} from 'expo-alarm';
import { useEffect, useState } from 'react';
import { AppState, Linking } from 'react-native';
import { askForPermission, askForScreen } from '@/lib/scheduling';

/** Whether alarms may ring. Looks again when the user comes back from the system's settings. */
export function useAlarmPermission() {
  const [status, setStatus] = useStatus(getAuthorizationStatus);

  /** The system asks only once. After that, only its settings can change it. */
  const change = () => {
    if (status === 'notDetermined') requestAuthorization().then(setStatus).catch(console.error);
    else if (status === 'denied') askForPermission('Your alarms can’t ring', '.');
    else Linking.openSettings().catch(console.error);
  };

  return { status, change };
}

/** Whether a ringing alarm can show itself. Android has permissions of their own for that. */
export function useScreenAccess() {
  const [access, setAccess] = useStatus(getScreenAccess);

  const change = () => {
    if (access === 'notDetermined') askForScreen().then(setAccess).catch(console.error);
    else openScreenSettings().catch(console.error);
  };

  return { access, change };
}

/** @param read - One of the functions of `expo-alarm`, so that it is always the same one */
function useStatus<T extends AuthorizationStatus | ScreenAccess>(read: () => Promise<T>) {
  const [status, setStatus] = useState<T | null>(null);

  useEffect(() => {
    const check = () => void read().then(setStatus).catch(console.error);
    check();
    const appState = AppState.addEventListener('change', (state) => {
      if (state === 'active') check();
    });
    return () => appState.remove();
  }, [read]);

  return [status, setStatus] as const;
}
