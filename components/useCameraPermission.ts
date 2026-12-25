import { Camera, type PermissionStatus } from 'expo-camera';
import { useEffect, useState } from 'react';
import { AppState, Linking } from 'react-native';

/**
 * Whether the camera may be used, for Settings. Unlike useCameraAccess, it never asks by itself:
 * opening Settings must not throw a permission prompt at the user.
 */
export function useCameraPermission() {
  const [status, setStatus] = useState<PermissionStatus | null>(null);

  useEffect(() => {
    const check = () =>
      void Camera.getCameraPermissionsAsync()
        .then((permission) => setStatus(permission.status))
        .catch(console.error);
    check();
    const appState = AppState.addEventListener('change', (state) => {
      if (state === 'active') check();
    });
    return () => appState.remove();
  }, []);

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
