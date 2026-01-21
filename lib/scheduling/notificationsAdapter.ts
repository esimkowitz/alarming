// Android/default notification adapter (stubs)
// iOS uses notificationsAdapter.ios.ts via Metro's platform extensions

import type { Alarm } from '../types';

/**
 * Schedule rolling window of notifications for an alarm.
 * iOS only - no-op on Android.
 */
export async function scheduleRollingWindow(
  _alarm: Alarm,
  _days?: number
): Promise<void> {
  // No-op on Android
}

/**
 * Cancel all notifications for an alarm.
 * iOS only - no-op on Android.
 */
export async function cancelAlarmNotifications(_alarmId: string): Promise<void> {
  // No-op on Android
}

/**
 * Cancel all alarm notifications.
 * iOS only - no-op on Android.
 */
export async function cancelAllAlarmNotifications(): Promise<void> {
  // No-op on Android
}
