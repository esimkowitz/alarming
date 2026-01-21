/**
 * iOS notification scheduling for alarm wake-up.
 *
 * Notifications fire 5 seconds before alarms to wake the app and start
 * media volume audio playback. This is part of a hybrid approach where:
 * - Notifications wake the app early for media volume audio
 * - AlarmKit provides reliable fallback and Lock Screen UI
 *
 * Uses a rolling window strategy to stay under iOS's ~64 notification limit.
 */

import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import type { Alarm } from '../types';

// How many days of notifications to schedule per alarm
const WINDOW_DAYS = 14;

// How many seconds before the alarm to fire the notification
const NOTIFICATION_LEAD_TIME_SECONDS = 5;

/**
 * Request notification permissions.
 * Returns true if notifications are authorized.
 */
export async function requestNotificationPermissions(): Promise<boolean> {
  if (Platform.OS !== 'ios') return true;

  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  if (existingStatus === 'granted') return true;

  const { status } = await Notifications.requestPermissionsAsync({
    ios: {
      allowAlert: true,
      allowSound: true,
      allowCriticalAlerts: false, // Requires Apple entitlement
      provideAppNotificationSettings: true,
    },
  });

  return status === 'granted';
}

/**
 * Schedule a notification for a specific alarm occurrence.
 *
 * @param alarm - The alarm to schedule
 * @param triggerDate - The exact time the alarm fires
 * @returns The notification identifier
 */
export async function scheduleAlarmNotification(
  alarm: Alarm,
  triggerDate: Date
): Promise<string> {
  // Schedule notification 5s before alarm time
  const notificationDate = new Date(triggerDate.getTime() - NOTIFICATION_LEAD_TIME_SECONDS * 1000);

  // Don't schedule if already in the past
  if (notificationDate.getTime() <= Date.now()) {
    return '';
  }

  const notificationId = `${alarm.id}_${triggerDate.getTime()}`;

  await Notifications.scheduleNotificationAsync({
    identifier: notificationId,
    content: {
      title: alarm.label || 'Alarm',
      body: formatTime(alarm.hour, alarm.minute),
      sound: false, // No notification sound - we play audio via JS at media volume
      data: {
        alarmId: alarm.id,
        soundId: alarm.soundId,
        volume: alarm.volume,
        type: 'alarm-wakeup',
        scheduledTime: triggerDate.getTime(),
      },
      // Note: interruptionLevel requires iOS 15+ and can cause issues on simulator
      categoryIdentifier: 'alarm',
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DATE,
      date: notificationDate,
    },
  });

  return notificationId;
}

/**
 * Schedule notifications for the next N days of alarm occurrences.
 * Uses a rolling window to stay under iOS notification limits.
 *
 * @param alarm - The alarm to schedule
 * @returns Array of scheduled notification identifiers
 */
export async function scheduleRollingWindow(alarm: Alarm): Promise<string[]> {
  if (Platform.OS !== 'ios' || !alarm.enabled) {
    return [];
  }

  console.log('[Notifications] scheduleRollingWindow for alarm:', alarm.id, 'hour:', alarm.hour, 'minute:', alarm.minute);

  // Cancel existing notifications for this alarm first
  await cancelAlarmNotifications(alarm.id);

  const occurrences = calculateNextOccurrences(alarm, WINDOW_DAYS);
  console.log('[Notifications] Calculated', occurrences.length, 'occurrences');

  const notificationIds: string[] = [];

  for (const date of occurrences) {
    console.log('[Notifications] Scheduling notification for:', date.toISOString());
    const id = await scheduleAlarmNotification(alarm, date);
    if (id) {
      notificationIds.push(id);
      console.log('[Notifications] Scheduled notification:', id);
    }
  }

  console.log('[Notifications] Scheduled', notificationIds.length, 'notifications total');
  return notificationIds;
}

/**
 * Cancel all scheduled notifications for an alarm.
 */
export async function cancelAlarmNotifications(alarmId: string): Promise<void> {
  if (Platform.OS !== 'ios') return;

  const scheduled = await Notifications.getAllScheduledNotificationsAsync();

  const toCancel = scheduled
    .filter((n) => n.identifier.startsWith(`${alarmId}_`))
    .map((n) => n.identifier);

  for (const id of toCancel) {
    await Notifications.cancelScheduledNotificationAsync(id);
  }
}

/**
 * Refresh notification windows for all enabled alarms.
 * Call this when the app wakes up to ensure notifications stay scheduled.
 */
export async function refreshAllNotificationWindows(alarms: Alarm[]): Promise<void> {
  if (Platform.OS !== 'ios') return;

  const enabledAlarms = alarms.filter((a) => a.enabled);

  for (const alarm of enabledAlarms) {
    await scheduleRollingWindow(alarm);
  }
}

/**
 * Cancel all alarm-related notifications.
 */
export async function cancelAllAlarmNotifications(): Promise<void> {
  if (Platform.OS !== 'ios') return;

  const scheduled = await Notifications.getAllScheduledNotificationsAsync();

  const alarmNotifications = scheduled.filter((n) =>
    n.content.data?.type === 'alarm-wakeup'
  );

  for (const n of alarmNotifications) {
    await Notifications.cancelScheduledNotificationAsync(n.identifier);
  }
}

/**
 * Calculate the next N days of alarm occurrences.
 *
 * @param alarm - The alarm to calculate
 * @param days - How many days to look ahead
 * @returns Array of Date objects for each occurrence
 */
export function calculateNextOccurrences(alarm: Alarm, days: number): Date[] {
  const occurrences: Date[] = [];
  const now = new Date();
  const endDate = new Date(now.getTime() + days * 24 * 60 * 60 * 1000);

  console.log('[Notifications] calculateNextOccurrences - now:', now.toLocaleString(), 'alarm time:', alarm.hour + ':' + alarm.minute);

  // Start from today
  let checkDate = new Date(now);
  checkDate.setHours(alarm.hour, alarm.minute, 0, 0);

  console.log('[Notifications] checkDate after setHours:', checkDate.toLocaleString());
  console.log('[Notifications] checkDate <= now?', checkDate.getTime() <= now.getTime());

  // If today's time has passed, start from tomorrow
  if (checkDate.getTime() <= now.getTime()) {
    checkDate.setDate(checkDate.getDate() + 1);
    console.log('[Notifications] Moved to tomorrow:', checkDate.toLocaleString());
  }

  while (checkDate <= endDate) {
    const dayOfWeek = checkDate.getDay(); // 0 = Sunday

    // Check if this day matches the alarm's repeat days
    // Empty repeatDays means one-time alarm
    if (alarm.repeatDays.length === 0 || alarm.repeatDays.includes(dayOfWeek)) {
      occurrences.push(new Date(checkDate));

      // For one-time alarms, only add one occurrence
      if (alarm.repeatDays.length === 0) {
        break;
      }
    }

    // Move to next day
    checkDate.setDate(checkDate.getDate() + 1);
  }

  return occurrences;
}

/**
 * Format time as HH:MM AM/PM for notification body.
 */
function formatTime(hour: number, minute: number): string {
  const ampm = hour >= 12 ? 'PM' : 'AM';
  const displayHour = hour % 12 || 12;
  const displayMinute = minute.toString().padStart(2, '0');
  return `${displayHour}:${displayMinute} ${ampm}`;
}
