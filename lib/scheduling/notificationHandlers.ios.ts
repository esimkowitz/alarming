/**
 * Notification event handlers for alarm wake-up.
 *
 * When a notification fires, it wakes the app and starts media volume
 * audio playback before AlarmKit fires (5 seconds later).
 *
 * After starting audio, we cancel the pending AlarmKit alarm to prevent
 * its audio session from interrupting our media volume playback.
 */

import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import { playAlarmSound } from '../audio/player';
import * as ExpoAlarm from 'expo-alarm';

// Store listeners for cleanup
let notificationReceivedListener: Notifications.EventSubscription | null = null;
let notificationResponseListener: Notifications.EventSubscription | null = null;

// Callback for when an alarm notification fires
type AlarmNotificationCallback = (data: {
  alarmId: string;
  soundId: string;
  volume: number;
}) => void;

let onAlarmNotificationFired: AlarmNotificationCallback | null = null;

/**
 * Initialize notification handlers.
 * Call this on app launch to set up listeners.
 *
 * @param onAlarmFired - Callback when an alarm notification fires
 */
export function initializeNotificationHandlers(
  onAlarmFired?: AlarmNotificationCallback
): void {
  if (Platform.OS !== 'ios') return;

  onAlarmNotificationFired = onAlarmFired ?? null;

  // Configure how notifications appear when app is in foreground
  Notifications.setNotificationHandler({
    handleNotification: async (notification) => {
      const data = notification.request.content.data;

      // If this is an alarm wake-up notification, start audio immediately
      if (data?.type === 'alarm-wakeup') {
        const alarmId = data.alarmId as string;
        const soundId = (data.soundId as string) || 'bell';
        const volume = (data.volume as number) ?? 1;

        console.log('[NotificationHandlers] *** ALARM NOTIFICATION FIRING ***');
        console.log('[NotificationHandlers] alarmId:', alarmId, 'soundId:', soundId, 'volume:', volume);
        console.log('[NotificationHandlers] Starting JS audio playback...');

        // Start media volume audio
        await playAlarmSound(soundId, volume);

        console.log('[NotificationHandlers] JS audio started');

        // Cancel the AlarmKit alarm to prevent its audio session from
        // interrupting our media volume playback. AlarmKit is scheduled
        // to fire 5s after this notification as a fallback.
        try {
          console.log('[NotificationHandlers] Canceling AlarmKit alarm to prevent interruption...');
          await ExpoAlarm.cancelAlarmKitOnly(alarmId);
          console.log('[NotificationHandlers] AlarmKit alarm canceled');
        } catch (error) {
          console.warn('[NotificationHandlers] Failed to cancel AlarmKit:', error);
          // Continue anyway - AlarmKit may not have been scheduled or already fired
        }

        // Dismiss this notification from notification center
        try {
          await Notifications.dismissNotificationAsync(notification.request.identifier);
          console.log('[NotificationHandlers] Notification dismissed from notification center');
        } catch (error) {
          console.warn('[NotificationHandlers] Failed to dismiss notification:', error);
        }

        // Notify callback if registered
        if (onAlarmNotificationFired) {
          onAlarmNotificationFired({
            alarmId,
            soundId,
            volume,
          });
        }

        // Don't show the notification banner since alarm is now active
        return {
          shouldShowAlert: false,
          shouldShowBanner: false,
          shouldShowList: false,
          shouldPlaySound: false,
          shouldSetBadge: false,
        };
      }

      // For other notifications, show normally
      return {
        shouldShowAlert: true,
        shouldShowBanner: true,
        shouldShowList: true,
        shouldPlaySound: true,
        shouldSetBadge: false,
      };
    },
  });

  // Handle notification received while app is in foreground/background
  notificationReceivedListener = Notifications.addNotificationReceivedListener(
    async (notification) => {
      const data = notification.request.content.data;

      if (data?.type === 'alarm-wakeup') {
        console.log('[NotificationHandlers] Alarm notification received:', data.alarmId);
        // Audio is started in the handler above
      }
    }
  );

  // Handle user tapping on notification
  notificationResponseListener = Notifications.addNotificationResponseReceivedListener(
    (response) => {
      const data = response.notification.request.content.data;

      if (data?.type === 'alarm-wakeup') {
        console.log('[NotificationHandlers] User tapped alarm notification:', data.alarmId);
        // The app should navigate to the ringing screen
        // This will be handled by the existing alarm event system
      }
    }
  );

  // Setup notification categories for action buttons
  setupNotificationCategories();

  console.log('[NotificationHandlers] Initialized');
}

/**
 * Setup notification action buttons for alarm notifications.
 */
async function setupNotificationCategories(): Promise<void> {
  if (Platform.OS !== 'ios') return;

  await Notifications.setNotificationCategoryAsync('alarm', [
    {
      identifier: 'snooze',
      buttonTitle: 'Snooze',
      options: {
        opensAppToForeground: false,
      },
    },
    {
      identifier: 'dismiss',
      buttonTitle: 'Dismiss',
      options: {
        opensAppToForeground: true,
        isDestructive: true,
      },
    },
  ]);
}

/**
 * Clean up notification listeners.
 * Call this when the app is unmounting.
 */
export function cleanupNotificationHandlers(): void {
  if (notificationReceivedListener) {
    notificationReceivedListener.remove();
    notificationReceivedListener = null;
  }

  if (notificationResponseListener) {
    notificationResponseListener.remove();
    notificationResponseListener = null;
  }

  onAlarmNotificationFired = null;
}

/**
 * Check if the app was launched from a notification.
 * Returns the alarm data if so.
 */
export async function getInitialNotification(): Promise<{
  alarmId: string;
  soundId: string;
  volume: number;
} | null> {
  if (Platform.OS !== 'ios') return null;

  const response = await Notifications.getLastNotificationResponseAsync();

  if (response) {
    const data = response.notification.request.content.data;

    if (data?.type === 'alarm-wakeup') {
      return {
        alarmId: data.alarmId as string,
        soundId: (data.soundId as string) || 'bell',
        volume: (data.volume as number) ?? 1,
      };
    }
  }

  return null;
}
