import { isPhoneLocked, unlockPhone } from 'expo-alarm';
import { useEffect, useEffectEvent, useState } from 'react';
import NfcManager, { NfcAdapter, NfcEvents, type TagEvent } from 'react-native-nfc-manager';

import { nfcState } from '@/lib/codes/nfcState';
import { tagValue } from '@/lib/codes/tags';

/** Why no tag can be read now, or `reading` */
export type ReaderState = 'missing' | 'locked' | 'off' | 'reading';

/** What to say when it is `locked` */
export const LOCKED_ADVICE = 'A locked phone can’t read tags, so unlock it first.';

export const unlockToRead = () => void unlockPhone().catch(console.error);

/** The system's settings, where NFC is switched on when it is `off` */
export const openNfcSettings = () => NfcManager.goToNfcSetting().catch(console.error);

/** The kinds of tags that iOS reads too. Without looking for what is written on them, it is faster. */
const FLAGS =
  NfcAdapter.FLAG_READER_NFC_A |
  NfcAdapter.FLAG_READER_NFC_V |
  NfcAdapter.FLAG_READER_SKIP_NDEF_CHECK;

/** NFC has a switch in the quick settings, which open over the app without telling it. */
const CHECK_MS = 1000;

async function readState(): Promise<ReaderState> {
  const nfc = await nfcState();
  if (nfc === 'missing') return nfc;
  // Android reads no tags on a locked phone, even if the app is shown there
  if (await isPhoneLocked()) return 'locked';
  return nfc === 'on' ? 'reading' : 'off';
}

/**
 * Android only: reads tags for as long as the page is there and `isOn`.
 *
 * @param onTag - Called once for a tag that is held to the phone, and with null for something that
 *   can't be used as one
 * @returns Null until it is known
 */
export function useTagReader(
  isOn: boolean,
  onTag: (value: string | null) => void
): ReaderState | null {
  const [state, setState] = useState<ReaderState | null>(null);

  useEffect(() => {
    if (!isOn) return;
    const check = () => void readState().then(setState).catch(console.error);
    check();
    const timer = setInterval(check, CHECK_MS);
    return () => clearInterval(timer);
  }, [isOn]);

  const found = useEffectEvent((value: string | null) => onTag(value));
  const isReading = isOn && state === 'reading';
  useEffect(() => {
    if (!isReading) return;
    let last: string | null | undefined;
    NfcManager.setEventListener(NfcEvents.DiscoverTag, ({ id }: TagEvent) => {
      if (!id) return;
      const value = tagValue(id);
      // It can lose touch with a tag for a moment
      if (value === last) return;
      last = value;
      found(value);
    });
    NfcManager.registerTagEvent({ isReaderModeEnabled: true, readerModeFlags: FLAGS }).catch(
      console.error
    );
    return () => {
      NfcManager.setEventListener(NfcEvents.DiscoverTag, null);
      NfcManager.unregisterTagEvent().catch(console.error);
    };
  }, [isReading]);

  return state;
}
