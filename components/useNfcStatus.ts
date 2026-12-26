import NfcManager from 'react-native-nfc-manager';
import { Platform } from 'react-native';

import { nfcState } from '@/lib/codes/nfcState';
import { useStatus } from './useStatus';

/** Whether tags can be read, for Settings. */
export function useNfcStatus() {
  const [state] = useStatus(nfcState);

  // Only Android has a switch for NFC. Its system page is the one place that can turn it on.
  const fix =
    state === 'off' && Platform.OS === 'android'
      ? () => void NfcManager.goToNfcSetting().catch(console.error)
      : undefined;

  return { state, fix };
}
