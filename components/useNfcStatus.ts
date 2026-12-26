import NfcManager, { NfcTech } from 'react-native-nfc-manager';
import { Platform } from 'react-native';

import { useStatus } from './useStatus';

/**
 * on: this phone reads tags and NFC is switched on.
 * off: this phone reads tags, but NFC is switched off (Android only: iOS has no switch).
 * missing: this phone cannot read tags at all.
 */
export type NfcState = 'on' | 'off' | 'missing';

async function readNfc(): Promise<NfcState> {
  // On iOS, ask about the tag session that the tag reader uses.
  const tech = Platform.OS === 'ios' ? NfcTech.MifareIOS : NfcTech.Ndef;
  if (!(await NfcManager.isSupported(tech))) return 'missing';
  return (await NfcManager.isEnabled()) ? 'on' : 'off';
}

/** Whether tags can be read, for Settings. */
export function useNfcStatus() {
  const [state] = useStatus(readNfc);

  // Only Android has a switch for NFC. Its system page is the one place that can turn it on.
  const fix =
    state === 'off' && Platform.OS === 'android'
      ? () => void NfcManager.goToNfcSetting().catch(console.error)
      : undefined;

  return { state, fix };
}
