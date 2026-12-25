import { Camera } from 'expo-camera';
import { Alert, type AlertButton } from 'react-native';

import { checkCamera } from './useCameraAccess';

jest.mock('expo-camera', () => ({
  Camera: { getCameraPermissionsAsync: jest.fn(), requestCameraPermissionsAsync: jest.fn() },
}));

const getPermission = jest.mocked(Camera.getCameraPermissionsAsync);

/** Presses a button of the next question, and returns what is asked */
function answerWith(title: string) {
  return jest.spyOn(Alert, 'alert').mockImplementation((_, __, buttons: AlertButton[] = []) => {
    buttons.find(({ text }) => text === title)?.onPress?.();
  });
}

beforeEach(() => jest.spyOn(console, 'error').mockImplementation());
afterEach(() => jest.restoreAllMocks());

test('an alarm can still be saved if the camera cannot be checked', async () => {
  getPermission.mockRejectedValue(new Error('No camera'));
  const alert = answerWith('Save anyway');

  await expect(checkCamera()).resolves.toBe(true);
  expect(alert.mock.calls[0][0]).toBe('Could not check the camera');
});
