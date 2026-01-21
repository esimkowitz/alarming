// Android/default alarm scheduling exports
// iOS uses index.ios.ts via Metro's platform extensions

import type { Alarm } from '../types';

// Cross-platform alarm scheduling using expo-alarm
export {
  scheduleAlarm,
  cancelAlarm,
  rescheduleAlarm,
  rescheduleAllAlarms,
  getScheduledAlarms,
  snoozeAlarm,
  dismissAlarm,
  requestAlarmPermissions,
  getAlarmPermissionStatus,
  hasAlarmPermissions,
} from './alarms';

// Re-export expo-alarm types
export type {
  AlarmConfig,
  AlarmSchedule,
  ScheduledAlarm,
  AlarmFiredEvent,
  AuthorizationStatus,
} from 'expo-alarm';

// Re-export the event hook
export { useAlarmEvent, addAlarmFiredListener } from 'expo-alarm';

// Background task (may still be useful for other purposes)
export {
  registerBackgroundFetch,
  unregisterBackgroundFetch,
  getBackgroundFetchStatus,
} from './backgroundTask';

// ============================================================================
// iOS notification stubs (no-op on Android)
// These functions are iOS-specific but may be imported from cross-platform code.
// On Android, they return early or provide default values.
// ============================================================================

/**
 * Request notification permissions.
 * iOS only - returns 'granted' on Android.
 */
export async function requestNotificationPermissions(): Promise<string> {
  return 'granted';
}

/**
 * Schedule a wake-up notification for an alarm.
 * iOS only - no-op on Android.
 */
export async function scheduleAlarmNotification(
  _alarmId: string,
  _triggerDate: Date,
  _soundId: string,
  _volume: number,
  _label?: string
): Promise<void> {
  // No-op on Android - alarm service handles wake-up
}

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
 * Refresh all notification windows for all alarms.
 * iOS only - no-op on Android.
 */
export async function refreshAllNotificationWindows(_alarms: Alarm[]): Promise<void> {
  // No-op on Android
}

/**
 * Cancel all alarm notifications.
 * iOS only - no-op on Android.
 */
export async function cancelAllAlarmNotifications(): Promise<void> {
  // No-op on Android
}

/**
 * Calculate next occurrences for an alarm.
 * Returns empty array on Android.
 */
export function calculateNextOccurrences(
  _alarm: Alarm,
  _count?: number
): Date[] {
  return [];
}

/**
 * Initialize notification handlers.
 * iOS only - no-op on Android.
 */
export function initializeNotificationHandlers(): void {
  // No-op on Android
}

/**
 * Clean up notification handlers.
 * iOS only - no-op on Android.
 */
export function cleanupNotificationHandlers(): void {
  // No-op on Android
}

/**
 * Get the initial notification that launched the app.
 * iOS only - returns null on Android.
 */
export async function getInitialNotification(): Promise<{
  alarmId: string;
  soundId: string;
  volume: number;
} | null> {
  return null;
}
