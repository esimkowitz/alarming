import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

/**
 * A short tap under the finger, for our own keys and switches. On Android it is not sent to the
 * vibrator, which would stop the vibration of an alarm that rings meanwhile.
 */
export const tap = () => {
  const felt =
    Platform.OS === 'android'
      ? Haptics.performAndroidHapticsAsync(Haptics.AndroidHaptics.Keyboard_Tap)
      : Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  felt.catch(console.error);
};

/** For something that was wrong */
export const wrong = () => {
  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(console.error);
};

/** For something that was right */
export const right = () => {
  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(console.error);
};
