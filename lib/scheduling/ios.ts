import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import type { Alarm } from '../types';

// Notification identifier format: alarmId for primary, alarmId-backup for backup, alarmId-day-N for repeat days
function getNotificationId(alarmId: string, type: 'primary' | 'backup' | number): string {
  if (type === 'primary') return alarmId;
  if (type === 'backup') return `${alarmId}-backup`;
  return `${alarmId}-day-${type}`; // type is weekday number
}

/**
 * Schedule notifications for a single alarm.
 * For repeating alarms, schedules one notification per repeat day.
 * For one-time alarms, schedules a single notification.
 */
export async function scheduleAlarmNotification(alarm: Alarm): Promise<string[]> {
  if (Platform.OS !== 'ios') {
    console.warn('scheduleAlarmNotification: iOS only');
    return [];
  }

  if (!alarm.enabled) {
    return [];
  }

  const scheduledIds: string[] = [];
  const notificationContent: Notifications.NotificationContentInput = {
    title: alarm.label || 'Alarm',
    body: formatTime(alarm.hour, alarm.minute),
    sound: alarm.soundId ? `${alarm.soundId}.wav` : true,
    data: { alarmId: alarm.id, type: 'primary' },
    interruptionLevel: 'timeSensitive',
  };

  if (alarm.repeatDays.length === 0) {
    // One-time alarm: schedule for next occurrence
    const trigger = getNextOccurrenceTrigger(alarm.hour, alarm.minute);
    const id = getNotificationId(alarm.id, 'primary');

    await Notifications.scheduleNotificationAsync({
      identifier: id,
      content: notificationContent,
      trigger,
    });
    scheduledIds.push(id);

    // Schedule backup notification 3 seconds later
    const backupId = getNotificationId(alarm.id, 'backup');
    const triggerDate = trigger.date instanceof Date ? trigger.date : new Date(trigger.date);
    await Notifications.scheduleNotificationAsync({
      identifier: backupId,
      content: {
        ...notificationContent,
        data: { alarmId: alarm.id, type: 'backup' },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: new Date(triggerDate.getTime() + 3000),
      },
    });
    scheduledIds.push(backupId);
  } else {
    // Repeating alarm: schedule one notification per repeat day
    for (const weekday of alarm.repeatDays) {
      const id = getNotificationId(alarm.id, weekday);
      // iOS weekday: 1 = Sunday, 2 = Monday, etc.
      // Our repeatDays: 0 = Sunday, 1 = Monday, etc.
      const iosWeekday = weekday + 1;

      await Notifications.scheduleNotificationAsync({
        identifier: id,
        content: {
          ...notificationContent,
          data: { alarmId: alarm.id, type: 'primary', weekday },
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.CALENDAR,
          weekday: iosWeekday,
          hour: alarm.hour,
          minute: alarm.minute,
          repeats: true,
        },
      });
      scheduledIds.push(id);

      // Schedule backup notification for each repeat day too
      // This is trickier for repeating - we'll handle backup differently
      // For now, rely on the primary notification's sound
    }
  }

  return scheduledIds;
}

/**
 * Cancel all notifications for an alarm.
 */
export async function cancelAlarmNotification(alarmId: string): Promise<void> {
  if (Platform.OS !== 'ios') return;

  // Get all scheduled notifications
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();

  // Find all notifications for this alarm
  const toCancel = scheduled.filter((n) => n.identifier.startsWith(alarmId));

  // Cancel them
  await Promise.all(
    toCancel.map((n) => Notifications.cancelScheduledNotificationAsync(n.identifier))
  );
}

/**
 * Reschedule all alarms. Called on app launch to ensure schedules are up to date.
 */
export async function rescheduleAllAlarms(alarms: Alarm[]): Promise<void> {
  if (Platform.OS !== 'ios') return;

  // Cancel all existing alarm notifications
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  await Promise.all(
    scheduled.map((n) => Notifications.cancelScheduledNotificationAsync(n.identifier))
  );

  // Apply priority scheduling algorithm
  const { toSchedule } = calculateSchedulingPlan(alarms);

  // Schedule all
  for (const alarm of toSchedule) {
    await scheduleAlarmNotification(alarm);
  }
}

/**
 * Calculate which alarms to schedule based on priority algorithm.
 * Priority: one-time alarms > repeating alarms with native repeat
 */
function calculateSchedulingPlan(alarms: Alarm[]): {
  toSchedule: Alarm[];
  overflow: Alarm[];
} {
  const MAX_NOTIFICATIONS = 64;

  const enabledAlarms = alarms.filter((a) => a.enabled);
  const oneTimeAlarms = enabledAlarms.filter((a) => a.repeatDays.length === 0);
  const repeatingAlarms = enabledAlarms.filter((a) => a.repeatDays.length > 0);

  // Calculate notification slots needed
  // One-time: 2 slots each (primary + backup)
  // Repeating: 1 slot per repeat day
  let slotsUsed = oneTimeAlarms.length * 2;
  const toSchedule: Alarm[] = [...oneTimeAlarms];
  const overflow: Alarm[] = [];

  for (const alarm of repeatingAlarms) {
    const slotsNeeded = alarm.repeatDays.length;
    if (slotsUsed + slotsNeeded <= MAX_NOTIFICATIONS) {
      toSchedule.push(alarm);
      slotsUsed += slotsNeeded;
    } else {
      overflow.push(alarm);
    }
  }

  // TODO: For overflow alarms, schedule as discrete dates instead of repeating
  // This would be handled by background fetch to maintain coverage

  return { toSchedule, overflow };
}

/**
 * Get trigger for next occurrence of a time.
 */
function getNextOccurrenceTrigger(hour: number, minute: number): Notifications.DateTriggerInput {
  const now = new Date();
  const target = new Date();
  target.setHours(hour, minute, 0, 0);

  // If time has passed today, schedule for tomorrow
  if (target <= now) {
    target.setDate(target.getDate() + 1);
  }

  return {
    type: Notifications.SchedulableTriggerInputTypes.DATE,
    date: target,
  };
}

/**
 * Format time for notification body.
 */
function formatTime(hour: number, minute: number): string {
  const period = hour >= 12 ? 'PM' : 'AM';
  const displayHour = hour % 12 || 12;
  const displayMinute = minute.toString().padStart(2, '0');
  return `${displayHour}:${displayMinute} ${period}`;
}

/**
 * Get all currently scheduled alarm notifications.
 */
export async function getScheduledAlarmNotifications(): Promise<
  Notifications.NotificationRequest[]
> {
  if (Platform.OS !== 'ios') return [];
  return Notifications.getAllScheduledNotificationsAsync();
}

/**
 * Cancel backup notification when primary succeeds.
 * Call this when the app wakes from a notification.
 */
export async function cancelBackupNotification(alarmId: string): Promise<void> {
  const backupId = getNotificationId(alarmId, 'backup');
  try {
    await Notifications.cancelScheduledNotificationAsync(backupId);
  } catch {
    // Backup may have already fired or not exist
  }
}

/**
 * Schedule a snooze notification for an alarm.
 * @param alarmId - The alarm ID to snooze
 * @param delayMinutes - Minutes until the snooze notification fires
 */
export async function scheduleSnoozeNotification(
  alarmId: string,
  delayMinutes: number
): Promise<string> {
  if (Platform.OS !== 'ios') {
    console.warn('scheduleSnoozeNotification: iOS only');
    return '';
  }

  const snoozeId = `${alarmId}-snooze`;

  // Cancel any existing snooze for this alarm
  try {
    await Notifications.cancelScheduledNotificationAsync(snoozeId);
  } catch {
    // May not exist
  }

  const triggerDate = new Date(Date.now() + delayMinutes * 60 * 1000);

  await Notifications.scheduleNotificationAsync({
    identifier: snoozeId,
    content: {
      title: 'Alarm (Snoozed)',
      body: `Snoozed alarm is ringing`,
      sound: true,
      data: { alarmId, type: 'snooze' },
      interruptionLevel: 'timeSensitive',
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DATE,
      date: triggerDate,
    },
  });

  return snoozeId;
}
