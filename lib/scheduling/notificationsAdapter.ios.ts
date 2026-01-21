// iOS notification adapter - delegates to real notifications implementation
// This file is bundled only for iOS via Metro's platform extensions

export {
  scheduleRollingWindow,
  cancelAlarmNotifications,
  cancelAllAlarmNotifications,
} from './notifications.ios';
