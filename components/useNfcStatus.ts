import NfcManager, { NfcTech } from 'react-native-nfc-manager';
import { useEffect, useState } from 'react';
import { AppState, Platform } from 'react-native';

/**
 * on: this phone reads tags and NFC is switched on.
 * off: this phone reads tags, but NFC is switched off (Android only: iOS has no switch).
 * missing: this phone cannot read tags at all.
 */
export type NfcState = 'on' | 'off' | 'missing';

async function readNfc(): Promise<NfcState> {
  // On iOS, ask about the tag session that the tag reader uses. An NDEF check is a different session.
  const tech = Platform.OS === 'ios' ? NfcTech.MifareIOS : NfcTech.Ndef;
  if (!(await NfcManager.isSupported(tech))) return 'missing';
  return (await NfcManager.isEnabled()) ? 'on' : 'off';
}

/** Whether tags can be read, for Settings. Looks again when the user comes back from the system's settings. */
export function useNfcStatus() {
  const [state, setState] = useState<NfcState | null>(null);

  useEffect(() => {
    const check = () => void readNfc().then(setState).catch(console.error);
    check();
    const appState = AppState.addEventListener('change', (next) => {
      if (next === 'active') check();
    });
    return () => appState.remove();
  }, []);

  // Only Android has a switch for NFC. Its system page is the one place that can turn it on.
  const fix =
    state === 'off' && Platform.OS === 'android'
      ? () => void NfcManager.goToNfcSetting().catch(console.error)
      : undefined;

  return { state, fix };
}
