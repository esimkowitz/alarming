import { Platform } from 'react-native';
import NfcManager, { NfcTech } from 'react-native-nfc-manager';

/**
 * on: this phone reads tags and NFC is switched on.
 * off: this phone reads tags, but NFC is switched off (Android only: iOS has no switch).
 * missing: this phone cannot read tags at all.
 */
export type NfcState = 'on' | 'off' | 'missing';

/** Whether tags can be read now. `canReadTags` says at once whether they ever can. */
export async function nfcState(): Promise<NfcState> {
  const isIOS = Platform.OS === 'ios';
  const tech = isIOS ? NfcTech.MifareIOS : NfcTech.NfcA;
  if (!(await NfcManager.isSupported(tech))) return 'missing';
  return isIOS || (await NfcManager.isEnabled()) ? 'on' : 'off';
}
