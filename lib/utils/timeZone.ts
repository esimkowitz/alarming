import { reloadAppAsync } from 'expo';

const currentZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone;

/** Where the app was started. `Date` keeps to that zone for as long as it runs. */
const startedIn = currentZone();

/** Pages with something on them that is not saved yet */
const UNSAVED = ['/alarm/', '/code/', '/challenge'];

/**
 * Starts the app again if the phone is in another time zone by now, or every time in it would be wrong.
 * Hermes has a way to tell it about the new zone, but React Native does not use it. The alarms
 * themselves are right either way, as the system or the native engine sets those.
 *
 * On a page with something unsaved, that has to wait until the app is opened the next time.
 */
export async function followTimeZone(pathname: string): Promise<void> {
  if (currentZone() === startedIn || UNSAVED.some((page) => pathname.startsWith(page))) return;
  await reloadAppAsync('The time zone changed');
}
