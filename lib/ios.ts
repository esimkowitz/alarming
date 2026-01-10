import { Platform } from 'react-native';

export function getIOSVersion(): number {
  if (Platform.OS !== 'ios') return 0;
  return parseInt(Platform.Version as string, 10);
}

export function isIOS26OrLater(): boolean {
  return getIOSVersion() >= 26;
}
