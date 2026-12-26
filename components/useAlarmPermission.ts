import {
  getAuthorizationStatus,
  getScreenAccess,
  openScreenSettings,
  requestAuthorization,
} from 'expo-alarm';
import { Linking } from 'react-native';

import { askForPermission, askForScreen } from '@/lib/scheduling';
import { useStatus } from './useStatus';

/** Whether alarms may ring. */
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
