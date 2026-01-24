// Cross-platform alarm scheduling using expo-alarm
export {
  scheduleAlarm,
  cancelAlarm,
  rescheduleAlarm,
  rescheduleAllAlarms,
  getScheduledAlarms,
  snoozeAlarm,
  dismissAlarm,
  stopAlarm,
  extendChallengeDeadline,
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
