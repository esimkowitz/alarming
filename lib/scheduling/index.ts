// iOS alarm scheduling
export {
  scheduleAlarmNotification,
  cancelAlarmNotification,
  rescheduleAllAlarms,
  getScheduledAlarmNotifications,
  cancelBackupNotification,
  scheduleSnoozeNotification,
} from './ios';

// Permissions
export {
  requestNotificationPermissions,
  getNotificationPermissions,
  hasAlarmPermissions,
  type NotificationPermissions,
  type PermissionStatus,
} from './permissions';

// Background task
export {
  registerBackgroundFetch,
  unregisterBackgroundFetch,
  getBackgroundFetchStatus,
} from './backgroundTask';
