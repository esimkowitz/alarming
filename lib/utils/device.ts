import { Platform } from 'react-native';

/** What to call the device in text: "your iPad" */
export const deviceName = Platform.OS !== 'ios' ? 'phone' : Platform.isPad ? 'iPad' : 'iPhone';
