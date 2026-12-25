import { hasNfc } from 'expo-alarm';
import { Platform } from 'react-native';
import NfcManager, { NfcError, NfcTech } from 'react-native-nfc-manager';

import { tagValue } from './tags';

/**
 * Known at once, so that a list never changes after it is shown: every iPhone with iOS 26 can read
 * tags, and no iPad can. On Android, NFC may still be switched off.
 */
export const canReadTags = Platform.OS === 'ios' ? !Platform.isPad : hasNfc();

/** Without a pause, a tag that stays at the phone is read again many times a second */
const PAUSE_MS = 500;

export type TagResult =
  | { status: 'found'; value: string }
  /** By the user, or by iOS after a minute */
  | { status: 'closed' }
  /** The phone can't or may not read tags */
  | { status: 'unavailable' };

interface ReadTagOptions {
  /** What Apple's sheet says at first */
  message: string;
  foundMessage: string;
  /**
   * What is wrong with a tag, or null if it is the right one. Called once for each tag, and with null
   * for something that can't be used as one.
   */
  check: (value: string | null) => string | null;
}

/** iOS only: `useTagReader` does this on Android. Opens Apple's sheet, and keeps it open until the right tag is held to the phone. Never throws. */
export async function readTag({
  message,
  foundMessage,
  check,
}: ReadTagOptions): Promise<TagResult> {
  try {
    if (!(await NfcManager.isSupported(NfcTech.MifareIOS))) return { status: 'unavailable' };

    await NfcManager.requestTechnology([NfcTech.MifareIOS, NfcTech.Iso15693IOS], {
      alertMessage: message,
    });
    let last: string | null | undefined;
    for (;;) {
      const tag = await NfcManager.getTag({ readNdef: false });
      // Without a number, it was gone before it could be read
      if (tag?.id) {
        const value = tagValue(tag.id);
        if (value !== last) {
          last = value;
          const problem = check(value);
          if (value && !problem) {
            // It counts, even if iOS closes the sheet at this very moment
            await NfcManager.setAlertMessageIOS(foundMessage).catch(() => {});
            await closeTagSheet();
            return { status: 'found', value };
          }
          if (problem) await NfcManager.setAlertMessageIOS(problem);
        }
      }
      await new Promise((resolve) => setTimeout(resolve, PAUSE_MS));
      await NfcManager.restartTechnologyRequestIOS();
    }
  } catch (error) {
    if (isUnavailable(error)) {
      console.error(error);
      return { status: 'unavailable' };
    }
    // Usually closed already. If not, the next one could not open.
    await closeTagSheet();
    return { status: 'closed' };
  }
}

const isUnavailable = (error: unknown) =>
  [NfcError.UnsupportedFeature, NfcError.SecurityViolation, NfcError.RadioDisabled].some(
    (kind) => error instanceof kind
  );

/** For a screen that goes away under the sheet, such as when the alarm rings again */
export const closeTagSheet = () => NfcManager.cancelTechnologyRequest().catch(() => {});
