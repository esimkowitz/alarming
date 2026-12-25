import { Camera, useCameraPermissions } from 'expo-camera';
import { useEffect } from 'react';
import { Alert, AppState, Linking } from 'react-native';

/** Whether the camera may be used. Asks at once, as the screen is no use without it. */
export function useCameraAccess() {
  const [permission, request, refresh] = useCameraPermissions();

  const isUnasked = permission?.status === 'undetermined';
  useEffect(() => {
    if (isUnasked) request();
  }, [isUnasked, request]);

  // It can be allowed in Settings, and Android keeps the app open meanwhile
  useEffect(() => {
    const changed = AppState.addEventListener('change', (state) => {
      if (state === 'active') refresh();
    });
    return () => changed.remove();
  }, [refresh]);

  const canAsk = permission?.canAskAgain ?? true;
  return {
    isAllowed: permission?.granted ?? false,
    isOff: !!permission && !permission.granted && !isUnasked,
    allowTitle: canAsk ? 'Allow the camera' : 'Open Settings',
    allow: () => void (canAsk ? request() : Linking.openSettings()),
  };
}

/**
 * For saving an alarm that needs the camera. A printed code never needed it before, and the alarm is
 * the worst moment to be asked. False if the user went to Settings instead.
 */
export async function checkCamera(): Promise<boolean> {
  let title = 'The camera is off';
  try {
    let permission = await Camera.getCameraPermissionsAsync();
    if (permission.status === 'undetermined') {
      permission = await Camera.requestCameraPermissionsAsync();
    }
    if (permission.granted) return true;
  } catch (error) {
    console.error(error);
    title = 'Could not check the camera';
  }

  return new Promise((resolve) =>
    Alert.alert(
      title,
      'Without it you can’t scan your code. You’d have to solve five sums instead.',
      [
        {
          text: 'Open Settings',
          onPress: () => {
            void Linking.openSettings();
            resolve(false);
          },
        },
        { text: 'Save anyway', onPress: () => resolve(true) },
      ],
      { onDismiss: () => resolve(false) }
    )
  );
}
