import Constants from 'expo-constants';
import { Platform } from 'react-native';

/** What to call the device in text: "your iPad" */
export const deviceName = Platform.OS !== 'ios' ? 'phone' : Platform.isPad ? 'iPad' : 'iPhone';

/** Where the system keeps this app's settings. iOS 27 often opens the first page of Settings instead. */
export const settingsPlace =
  Platform.OS === 'ios'
    ? `Settings > Apps > ${Constants.expoConfig?.name ?? 'Alarming'}`
    : 'Settings';
