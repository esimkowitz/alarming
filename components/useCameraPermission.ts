import { Camera } from 'expo-camera';
import { Linking } from 'react-native';

import { useStatus } from './useStatus';

const readCamera = async () => (await Camera.getCameraPermissionsAsync()).status;

/**
 * Whether the camera may be used, for Settings. Unlike useCameraAccess, it never asks by itself:
 * opening Settings must not throw a permission prompt at the user.
 */
export function useCameraPermission() {
  const [status, setStatus] = useStatus(readCamera);

  /** Asks once, while the system still may. After that, only its settings can change it. */
  const change = () => {
    if (status === 'undetermined') {
      Camera.requestCameraPermissionsAsync()
        .then((permission) => setStatus(permission.status))
        .catch(console.error);
    } else {
      Linking.openSettings().catch(console.error);
    }
  };

  return { status, change };
}
