// iOS-specific alarm scheduling exports
// This file is bundled only for iOS via Metro's platform extensions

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

// iOS notifications for alarm wake-up (media volume audio)
export {
  requestNotificationPermissions,
  scheduleAlarmNotification,
  scheduleRollingWindow,
  cancelAlarmNotifications,
  refreshAllNotificationWindows,
  cancelAllAlarmNotifications,
  calculateNextOccurrences,
} from './notifications.ios';

// Notification event handlers
export {
  initializeNotificationHandlers,
  cleanupNotificationHandlers,
  getInitialNotification,
} from './notificationHandlers.ios';
