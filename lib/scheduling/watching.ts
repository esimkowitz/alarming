import { AppState } from 'react-native';

let watching = false;

/**
 * Whether a change to an alarm happens in front of the user, so that it may be animated. Not at launch,
 * while the app is off screen, or while it catches up with what happened then: by the time the user sees
 * the alarms, they should just be as they are.
 */
export const isWatching = (): boolean => watching;

/** The app left the screen. */
export function stopWatching(): void {
  watching = false;
}

/** Bring the alarms up to date. What changes after that is seen to change. */
export async function catchUp(refresh: () => Promise<void>): Promise<void> {
  try {
    await refresh();
  } finally {
    // A button on the Lock Screen can start the app without ever showing it
    if (AppState.currentState !== 'background') watching = true;
  }
}
