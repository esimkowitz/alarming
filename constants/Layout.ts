import { Platform } from 'react-native';

/**
 * Where text can start on a screen shown while an alarm rings. iOS draws its own alarm banner over
 * the top of the app, and it reaches just as far down on phones with a small safe area.
 */
export const belowAlarmBanner = (topInset: number) =>
  Platform.OS === 'ios' ? Math.max(topInset + 52, 114) : topInset + 32;
