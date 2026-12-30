import type { AuthorizationStatus, ScreenAccess } from 'expo-alarm';

import type { AppSettings } from '../types';

/** Someone with an alarm knows the app, so an update or a restored phone never greets them. */
export const isNewHere = (
  { hasSeenWelcome }: Pick<AppSettings, 'hasSeenWelcome'>,
  alarms: unknown[]
): boolean => !hasSeenWelcome && alarms.length === 0;

/**
 * The page after "How I work", and after each answer to the system. An alarm that can't ring is a
 * false promise, so the first one is only made once alarms are allowed.
 *
 * @param screen - Whether notifications are allowed. Alarms ring without, so a no does not matter here.
 */
export function nextStep(
  status: AuthorizationStatus,
  screen: ScreenAccess
): 'allow' | 'denied' | 'alarm' {
  if (status === 'denied') return 'denied';
  return status === 'notDetermined' || screen === 'notDetermined' ? 'allow' : 'alarm';
}
